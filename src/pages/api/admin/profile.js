/**
 * Self-service account profile, notification/communication preferences,
 * password change (with strong policy + security alert email), and session management.
 */
import { sendTemplatedEmail } from "@/lib/email/service";
import { getUserPreferences } from "@/lib/notifications";
import { sanitizeFields } from "@/lib/rbac";
import { validatePasswordPolicy } from "@/lib/security";
import { requireApiPermission } from "@/lib/supabase/auth";
import { logAudit } from "@/lib/supabase/cms";
import { getSupabaseAdminClient, getSupabaseServerClient } from "@/lib/supabase/server";
import { revokeAllSessions } from "@/lib/supabase/sessions";
import { appendSetCookie, revokeUserAdminSessions, sessionCookie } from "@/lib/adminSession";

export default async function handler(req, res) {
  const session = await requireApiPermission(req, res, "dashboard.view");
  if (!session) return;
  const supabase = getSupabaseAdminClient();

  if (req.method === "GET") {
    const prefs = await getUserPreferences(session.user.id);
    return res.json({
      id: session.user.id,
      email: session.user.email,
      roles: session.roles,
      permissions: session.permissions,
      profile: {
        full_name: session.profile?.full_name ?? session.user.user_metadata?.full_name ?? "",
        job_title: session.profile?.job_title ?? "",
        department: session.profile?.department ?? "",
        phone: session.profile?.phone ?? "",
        bio: session.profile?.bio ?? "",
        avatar_url: session.profile?.avatar_url ?? "",
      },
      preferences: prefs,
    });
  }

  if (req.method !== "PUT") {
    res.setHeader("Allow", "GET,PUT");
    return res.status(405).json({ error: "Method not allowed" });
  }
  if (!supabase) return res.status(503).json({ error: "Supabase service role client is not configured." });

  const { action, password, email, profile, preferences } = req.body ?? {};
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.okyerejayconsult.tech";

  if (action === "sign_out_all") {
    // Ends this session too: every device, this one included, has to sign in again.
    await revokeUserAdminSessions(supabase, session.user.id, { reason: "sign_out_all" });
    appendSetCookie(res, sessionCookie("", { clear: true }));
    const revoked = await revokeAllSessions(supabase, session.user.id);
    if (!revoked.ok) return res.status(500).json({ error: `Could not revoke sessions: ${revoked.error}` });
    await logAudit({ user: session.user, role: session.role, action: "sign_out_all", table: "auth.users", recordId: session.user.id });
    return res.json({ ok: true, signedOut: true, message: "All sessions revoked." });
  }

  if (password) {
    const check = validatePasswordPolicy(password);
    if (!check.ok) return res.status(400).json({ error: check.errors.join(" "), details: check.errors });
    const { error } = await supabase.auth.admin.updateUserById(session.user.id, { password });
    if (error) return res.status(400).json({ error: error.message });
    // Anyone signed in elsewhere with the old password is signed out; this session stays.
    await revokeUserAdminSessions(supabase, session.user.id, { exceptId: session.sessionId, reason: "password_change" });
    // Supabase ends every login of the account on a password change, this one included, so sign
    // this browser straight back in with the new password (fresh httpOnly cookies on this response).
    await getSupabaseServerClient(req, res)?.auth.signInWithPassword({ email: session.user.email, password }).catch(() => null);
    await sendTemplatedEmail({
      templateKey: "password_changed",
      to: session.user.email,
      variables: { user_name: session.profile?.full_name || session.user.email, user_email: session.user.email, action_url: `${siteUrl}/admin/profile` },
    }).catch(() => null);
    await logAudit({ user: session.user, role: session.role, action: "password_change", table: "auth.users", recordId: session.user.id });
    return res.json({ ok: true, message: "Password updated." });
  }

  if (email && email !== session.user.email) {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ error: "Valid email required." });
    const { error } = await supabase.auth.admin.updateUserById(session.user.id, { email });
    if (error) return res.status(400).json({ error: error.message });
    await revokeUserAdminSessions(supabase, session.user.id, { exceptId: session.sessionId, reason: "email_change" });
    await sendTemplatedEmail({
      templateKey: "email_changed",
      // Alert the previous owner too, so a hijacked session cannot silently take over the account.
      to: [session.user.email, email].filter(Boolean),
      variables: { user_name: session.profile?.full_name || email, user_email: email, action_url: `${siteUrl}/admin/profile` },
    }).catch(() => null);
    await logAudit({ user: session.user, role: session.role, action: "email_change", table: "auth.users", recordId: session.user.id, summary: email });
  }

  if (profile && typeof profile === "object") {
    const patch = sanitizeFields(profile, ["full_name", "job_title", "department", "phone", "bio", "avatar_url"]);
    if (patch.avatar_url && !/^(https?:\/\/|\/)/.test(patch.avatar_url)) {
      return res.status(400).json({ error: "Avatar URL must be a valid http(s) or relative path." });
    }
    await supabase.from("staff_profiles").upsert(
      { user_id: session.user.id, email: session.user.email, ...patch, updated_at: new Date().toISOString() },
      { onConflict: "user_id" },
    );
  }

  if (preferences && typeof preferences === "object") {
    const prefPatch = sanitizeFields(preferences, [
      "email_notifications",
      "in_app_notifications",
      "application_alerts",
      "contact_alerts",
      "security_alerts",
      "reminder_emails",
      "marketing_opt_in",
      "digest_frequency",
    ]);
    await supabase.from("user_preferences").upsert(
      { user_id: session.user.id, ...prefPatch, updated_at: new Date().toISOString() },
      { onConflict: "user_id" },
    );
  }

  await logAudit({ user: session.user, role: session.role, action: "update_profile", table: "staff_profiles", recordId: session.user.id });
  return res.json({ ok: true, message: "Profile updated." });
}
