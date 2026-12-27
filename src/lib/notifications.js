/**
 * Centralized in-app notification & scheduled reminder service.
 * Respects user_preferences and prevents duplicates via dedupe_key.
 */
import { getSupabaseAdminClient } from "@/lib/supabase/server";
import { sendTemplatedEmail } from "@/lib/email/service";

const PREF_BY_TYPE = {
  application: "application_alerts",
  contact: "contact_alerts",
  security: "security_alerts",
  reminder: "reminder_emails",
};

export async function getUserPreferences(userId) {
  const defaults = {
    email_notifications: true,
    in_app_notifications: true,
    application_alerts: true,
    contact_alerts: true,
    security_alerts: true,
    reminder_emails: true,
    marketing_opt_in: false,
    digest_frequency: "instant",
  };
  const supabase = getSupabaseAdminClient();
  if (!supabase || !userId) return defaults;
  try {
    const { data } = await supabase.from("user_preferences").select("*").eq("user_id", userId).maybeSingle();
    return data ? { ...defaults, ...data } : defaults;
  } catch {
    return defaults;
  }
}

export async function createNotification({
  userId = null,
  targetRole = null,
  type = "system",
  title,
  body,
  link = null,
  dedupeKey = null,
  metadata = {},
}) {
  const supabase = getSupabaseAdminClient();
  if (!supabase) return { ok: false, skipped: true };

  if (userId) {
    const prefs = await getUserPreferences(userId);
    if (!prefs.in_app_notifications) return { ok: true, suppressed: true };
  }

  try {
    const row = {
      user_id: userId,
      target_role: targetRole,
      type,
      title: String(title).slice(0, 160),
      body: String(body).slice(0, 1000),
      link,
      dedupe_key: dedupeKey,
      metadata,
    };
    const { data, error } = dedupeKey
      ? await supabase.from("notifications").upsert(row, { onConflict: "dedupe_key", ignoreDuplicates: true }).select().maybeSingle()
      : await supabase.from("notifications").insert(row).select().single();
    if (error) return { ok: false, error: error.message };
    return { ok: true, data };
  } catch (err) {
    return { ok: false, error: err?.message ?? "Notification error" };
  }
}

export async function scheduleReminder({ userId = null, title, message, scheduledFor, channel = "both", targetType = null, targetId = null, dedupeKey = null }) {
  const supabase = getSupabaseAdminClient();
  if (!supabase) return { data: null, error: { message: "Supabase service role client is not configured." } };
  return supabase
    .from("reminders")
    .insert({
      user_id: userId,
      title: String(title).slice(0, 160),
      message: String(message).slice(0, 1000),
      target_type: targetType,
      target_id: targetId,
      scheduled_for: new Date(scheduledFor).toISOString(),
      channel: ["in_app", "email", "both"].includes(channel) ? channel : "both",
      status: "pending",
      dedupe_key: dedupeKey,
    })
    .select()
    .single();
}

/** Processes all due reminders safely without sending duplicates. */
export async function processDueReminders({ limit = 25 } = {}) {
  const supabase = getSupabaseAdminClient();
  if (!supabase) return { processed: 0, sent: 0, failed: 0, skipped: true };

  const now = new Date().toISOString();
  const { data: due, error } = await supabase
    .from("reminders")
    .select("*")
    .eq("status", "pending")
    .lte("scheduled_for", now)
    .order("scheduled_for", { ascending: true })
    .limit(limit);

  if (error || !due?.length) return { processed: 0, sent: 0, failed: 0 };

  let sent = 0;
  let failed = 0;
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.okyerejayconsult.tech";

  for (const reminder of due) {
    try {
      const wantsInApp = reminder.channel === "in_app" || reminder.channel === "both";
      const wantsEmail = reminder.channel === "email" || reminder.channel === "both";

      if (wantsInApp) {
        await createNotification({
          userId: reminder.user_id,
          targetRole: reminder.user_id ? null : "admin",
          type: "reminder",
          title: reminder.title,
          body: reminder.message,
          link: "/admin/notifications",
          dedupeKey: `reminder-inapp-${reminder.id}`,
        });
      }

      if (wantsEmail && reminder.user_id) {
        const prefs = await getUserPreferences(reminder.user_id);
        const typeFlag = PREF_BY_TYPE.reminder;
        if (prefs.email_notifications && prefs[typeFlag] && prefs.digest_frequency !== "off") {
          const { data: staff } = await supabase.from("staff_profiles").select("email, full_name").eq("user_id", reminder.user_id).maybeSingle();
          if (staff?.email) {
            await sendTemplatedEmail({
              templateKey: "reminder_notification",
              to: staff.email,
              idempotencyKey: `reminder-email-${reminder.id}`,
              variables: {
                user_name: staff.full_name || staff.email,
                subject: reminder.title,
                message_body: reminder.message,
                action_url: `${siteUrl}/admin/notifications`,
              },
            });
          }
        }
      }

      await supabase
        .from("reminders")
        .update({ status: "sent", sent_at: new Date().toISOString(), attempts: (reminder.attempts ?? 0) + 1, last_error: null })
        .eq("id", reminder.id);
      sent++;
    } catch (err) {
      const attempts = (reminder.attempts ?? 0) + 1;
      await supabase
        .from("reminders")
        .update({ status: attempts >= 3 ? "failed" : "pending", attempts, last_error: err?.message ?? "Reminder error" })
        .eq("id", reminder.id);
      failed++;
    }
  }

  return { processed: due.length, sent, failed };
}
