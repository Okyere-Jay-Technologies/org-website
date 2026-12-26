/**
 * Centralized email delivery service with:
 * - DB-backed or built-in responsive templates
 * - Idempotency protection via email_logs.idempotency_key
 * - Header-injection sanitization
 * - Honest delivery status ('accepted' | 'skipped_unconfigured' | 'retrying' | 'failed')
 * - Retry scheduling with exponential backoff for transient provider failures
 */
import { getSupabaseAdminClient } from "@/lib/supabase/server";
import { stripHeaderControlChars } from "@/lib/security";
import { DEFAULT_EMAIL_TEMPLATES, renderEmailTemplate } from "./templates";

const RESEND_URL = "https://api.resend.com/emails";
const DEFAULT_MAX_ATTEMPTS = 3;

export async function resolveTemplate(templateKey) {
  const fallback = DEFAULT_EMAIL_TEMPLATES[templateKey];
  const supabase = getSupabaseAdminClient();
  if (!supabase) return fallback ?? null;
  try {
    const { data, error } = await supabase
      .from("email_templates")
      .select("*")
      .eq("key", templateKey)
      .eq("is_active", true)
      .maybeSingle();
    if (!error && data) return data;
  } catch {
    // Table may not exist before migration; use built-in default.
  }
  return fallback ?? null;
}

/**
 * Low-level Resend sender. NEVER claims "accepted" without a 2xx response from Resend.
 */
export async function sendRawEmail({ from, to, subject, text, html, replyTo, attachments }) {
  const safeSubject = stripHeaderControlChars(subject);
  const safeReplyTo = replyTo ? stripHeaderControlChars(replyTo) : undefined;
  const key = process.env.RESEND_API_KEY;

  if (!key) {
    console.warn("[email] RESEND_API_KEY not configured — delivery skipped:", { to, subject: safeSubject });
    return { ok: false, status: "skipped_unconfigured", error: "RESEND_API_KEY is not configured." };
  }

  try {
    const body = {
      from: stripHeaderControlChars(from),
      to: Array.isArray(to) ? to.map(stripHeaderControlChars) : [stripHeaderControlChars(to)],
      subject: safeSubject,
      text,
    };
    if (html) body.html = html;
    if (safeReplyTo) body.reply_to = safeReplyTo;
    if (attachments?.length) body.attachments = attachments;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10_000);
    const res = await fetch(RESEND_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: controller.signal,
    }).finally(() => clearTimeout(timer));

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const transient = res.status >= 500 || res.status === 429;
      return {
        ok: false,
        status: transient ? "retrying" : "failed",
        error: data.message ?? `Resend HTTP ${res.status}`,
      };
    }
    return { ok: true, status: "accepted", providerId: data.id ?? null };
  } catch (error) {
    return { ok: false, status: "retrying", error: error?.message ?? "Network error" };
  }
}

/**
 * Renders a template, enforces idempotency, sends via Resend, and logs to email_logs.
 * Returns { ok, status, duplicate?, providerId?, error?, logId? }.
 */
export async function sendTemplatedEmail({
  templateKey,
  to,
  variables = {},
  from = process.env.EMAIL_FROM ?? "noreply@okyerejayconsult.tech",
  replyTo,
  attachments,
  reference = null,
  idempotencyKey = null,
  metadata = {},
  // Variable names holding one-time secrets (e.g. a password-reset action_url).
  // They are never written to email_logs, and such emails are not auto-retried
  // because a retry could not rebuild the link.
  redactVariables = [],
}) {
  const supabase = getSupabaseAdminClient();

  if (supabase && idempotencyKey) {
    try {
      const { data: existing } = await supabase
        .from("email_logs")
        .select("id, status, provider_id")
        .eq("idempotency_key", idempotencyKey)
        .maybeSingle();
      if (existing && (existing.status === "accepted" || existing.status === "queued")) {
        return { ok: true, duplicate: true, status: existing.status, providerId: existing.provider_id, logId: existing.id };
      }
    } catch {
      // Migration not applied yet; continue without dedupe.
    }
  }

  const template = await resolveTemplate(templateKey);
  if (!template) {
    return { ok: false, status: "failed", error: `Unknown email template: ${templateKey}` };
  }

  const rendered = renderEmailTemplate(template, variables);
  const delivery = await sendRawEmail({
    from,
    to,
    subject: rendered.subject,
    text: rendered.text,
    html: rendered.html,
    replyTo,
    attachments,
  });

  const hasSecrets = redactVariables.length > 0;
  if (hasSecrets && delivery.status === "retrying") {
    delivery.status = "failed";
    delivery.error = `${delivery.error ?? "Delivery failed"} (not retried: contains a one-time link)`;
  }
  const nextRetryAt =
    delivery.status === "retrying" ? new Date(Date.now() + 5 * 60 * 1000).toISOString() : null;
  // Message bodies (enquiries, cover notes) are personal data: keep them only while a retry is
  // pending so the retry can rebuild the email; they are scrubbed once delivered or exhausted.
  const loggedVariables = {
    ...variables,
    message_body: delivery.status === "retrying" ? variables.message_body : undefined,
  };
  for (const key of redactVariables) loggedVariables[key] = "[redacted]";

  let logId = null;
  if (supabase) {
    try {
      const { data } = await supabase
        .from("email_logs")
        .upsert(
          {
            idempotency_key: idempotencyKey || null,
            template_key: templateKey,
            reference,
            recipient: Array.isArray(to) ? to.join(", ") : String(to),
            subject: rendered.subject,
            status: delivery.status,
            provider_id: delivery.providerId ?? null,
            error_message: delivery.error ?? null,
            attempts: 1,
            max_attempts: DEFAULT_MAX_ATTEMPTS,
            next_retry_at: nextRetryAt,
            metadata: { ...metadata, variables: loggedVariables },
          },
          { onConflict: "idempotency_key" },
        )
        .select("id")
        .maybeSingle();
      logId = data?.id ?? null;
    } catch {
      // Log persistence is best-effort when migration isn't applied yet.
    }
  }

  return { ...delivery, logId, subject: rendered.subject };
}

/** Retries emails stuck in status='retrying' whose next_retry_at has passed. */
export async function processEmailRetries({ limit = 20 } = {}) {
  const supabase = getSupabaseAdminClient();
  if (!supabase) return { processed: 0, accepted: 0, failed: 0, skipped: true };

  const now = new Date().toISOString();
  const { data: rows, error } = await supabase
    .from("email_logs")
    .select("*")
    .eq("status", "retrying")
    .lte("next_retry_at", now)
    .order("next_retry_at", { ascending: true })
    .limit(limit);

  if (error || !rows?.length) return { processed: 0, accepted: 0, failed: 0 };

  let accepted = 0;
  let failed = 0;
  const from = process.env.EMAIL_FROM ?? "noreply@okyerejayconsult.tech";

  for (const row of rows) {
    const template = await resolveTemplate(row.template_key);
    if (!template) {
      await supabase
        .from("email_logs")
        .update({ status: "failed", error_message: "Template missing", next_retry_at: null, metadata: { ...(row.metadata ?? {}), variables: { ...(row.metadata?.variables ?? {}), message_body: undefined } } })
        .eq("id", row.id);
      failed++;
      continue;
    }
    const rendered = renderEmailTemplate(template, row.metadata?.variables ?? {});
    const scrubbedMetadata = {
      ...(row.metadata ?? {}),
      variables: { ...(row.metadata?.variables ?? {}), message_body: undefined },
    };
    const res = await sendRawEmail({ from, to: row.recipient, subject: rendered.subject, text: rendered.text, html: rendered.html });
    const attempts = (row.attempts ?? 1) + 1;
    if (res.ok) {
      await supabase.from("email_logs").update({ status: "accepted", provider_id: res.providerId ?? null, error_message: null, attempts, next_retry_at: null, metadata: scrubbedMetadata }).eq("id", row.id);
      accepted++;
    } else {
      const exhausted = attempts >= (row.max_attempts ?? DEFAULT_MAX_ATTEMPTS) || res.status === "failed";
      const backoffMs = Math.min(60, Math.pow(2, attempts) * 5) * 60 * 1000;
      await supabase
        .from("email_logs")
        .update({
          status: exhausted ? "failed" : "retrying",
          error_message: res.error ?? "Retry failed",
          attempts,
          next_retry_at: exhausted ? null : new Date(Date.now() + backoffMs).toISOString(),
          ...(exhausted ? { metadata: scrubbedMetadata } : {}),
        })
        .eq("id", row.id);
      if (exhausted) failed++;
    }
  }

  return { processed: rows.length, accepted, failed };
}
