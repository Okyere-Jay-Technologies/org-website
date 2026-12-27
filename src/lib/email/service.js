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
import { classifySmtpError, getEmailProvider } from "./provider.js";
import { DEFAULT_EMAIL_BRAND, DEFAULT_EMAIL_FROM, DEFAULT_EMAIL_TEMPLATES, renderEmailTemplate } from "./templates";
import { socialLinks } from "@/data/site";

const RESEND_URL = "https://api.resend.com/emails";
const DEFAULT_MAX_ATTEMPTS = 3;

let brandCache = { at: 0, value: null };

/**
 * Company details for the email shell: the live Company profile (socials, phone, address) when the
 * CMS is reachable, otherwise the built-in defaults. Cached for 5 minutes.
 */
export async function getEmailBrand() {
  if (brandCache.value && Date.now() - brandCache.at < 5 * 60_000) return brandCache.value;
  let brand = DEFAULT_EMAIL_BRAND;
  try {
    const { getSite } = await import("@/lib/content");
    const site = await getSite();
    if (site) {
      brand = {
        ...DEFAULT_EMAIL_BRAND,
        companyName: site.name || DEFAULT_EMAIL_BRAND.companyName,
        tagline: site.tagline || DEFAULT_EMAIL_BRAND.tagline,
        siteUrl: process.env.NEXT_PUBLIC_SITE_URL || site.url || DEFAULT_EMAIL_BRAND.siteUrl,
        email: site.email || DEFAULT_EMAIL_BRAND.email,
        phone: site.phone?.display || DEFAULT_EMAIL_BRAND.phone,
        address: site.address ? [site.address.street, site.address.city, site.address.country].filter(Boolean).join(", ") : DEFAULT_EMAIL_BRAND.address,
        socials: socialLinks(site.socials),
      };
    }
  } catch {
    // CMS unreachable: the defaults still give a complete, branded email.
  }
  brandCache = { at: Date.now(), value: brand };
  return brand;
}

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

async function sendViaSmtp({ from, to, subject, text, html, replyTo, attachments, headers }) {
  const env = process.env;
  if (!env.SMTP_HOST || !env.SMTP_USER || !env.SMTP_PASS) {
    return { ok: false, status: "skipped_unconfigured", error: "SMTP_HOST, SMTP_USER and SMTP_PASS must be set." };
  }
  const port = Number(env.SMTP_PORT ?? 465);
  const secure = env.SMTP_SECURE ? env.SMTP_SECURE === "true" : port === 465;
  // Server-only dependency; required lazily so it never reaches a client bundle.
  const nodemailer = require("nodemailer");
  // One short-lived connection per send: serverless functions do not keep pools alive.
  const transport = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port,
    secure,
    requireTLS: !secure,
    // Encrypted with a verified certificate, TLS 1.2 or newer, or no send at all.
    tls: { minVersion: "TLSv1.2", rejectUnauthorized: true },
    auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
  });
  try {
    const info = await transport.sendMail({
      from,
      to,
      subject,
      text,
      html: html || undefined,
      replyTo: replyTo || undefined,
      headers: headers && Object.keys(headers).length ? headers : undefined,
      attachments: (attachments ?? []).map((a) => ({ filename: a.filename, content: a.content, encoding: "base64" })),
    });
    const accepted = (info.accepted ?? []).length > 0 && (info.rejected ?? []).length === 0;
    if (!accepted) return { ok: false, status: "failed", error: `SMTP rejected: ${(info.rejected ?? []).join(", ")}` };
    return { ok: true, status: "accepted", providerId: info.messageId ?? null };
  } catch (error) {
    return { ok: false, status: classifySmtpError(error), error: error?.response ?? error?.message ?? "SMTP error" };
  } finally {
    transport.close();
  }
}

async function sendViaResend({ from, to, subject, text, html, replyTo, attachments, headers }) {
  const key = process.env.RESEND_API_KEY;
  if (!key) return { ok: false, status: "skipped_unconfigured", error: "RESEND_API_KEY is not configured." };
  try {
    const body = { from, to, subject, text };
    if (html) body.html = html;
    if (replyTo) body.reply_to = replyTo;
    if (attachments?.length) body.attachments = attachments;
    if (headers && Object.keys(headers).length) body.headers = headers;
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
      return { ok: false, status: transient ? "retrying" : "failed", error: data.message ?? `Resend HTTP ${res.status}` };
    }
    return { ok: true, status: "accepted", providerId: data.id ?? null };
  } catch (error) {
    return { ok: false, status: "retrying", error: error?.message ?? "Network error" };
  }
}

/**
 * Low-level sender (Zoho/any SMTP or Resend). NEVER claims "accepted" without the provider
 * confirming it. Sanitizes headers against injection before any provider sees them.
 */
export async function sendRawEmail({ from, to, subject, text, html, replyTo, attachments, headers }) {
  const message = {
    from: stripHeaderControlChars(from),
    to: Array.isArray(to) ? to.map(stripHeaderControlChars) : [stripHeaderControlChars(to)],
    subject: stripHeaderControlChars(subject),
    text,
    html,
    replyTo: replyTo ? stripHeaderControlChars(replyTo) : undefined,
    attachments,
    // Extra headers (e.g. List-Unsubscribe), names and values cleaned against header injection.
    headers: Object.fromEntries(
      Object.entries(headers ?? {})
        .filter(([name]) => /^[A-Za-z][A-Za-z0-9-]{1,40}$/.test(name))
        .map(([name, value]) => [name, stripHeaderControlChars(String(value)).slice(0, 900)]),
    ),
  };
  const provider = getEmailProvider();
  if (!provider) {
    console.warn("[email] No email provider configured (SMTP_* or RESEND_API_KEY) — delivery skipped:", {
      to: message.to,
      subject: message.subject,
    });
    return { ok: false, status: "skipped_unconfigured", error: "No email provider is configured." };
  }
  return provider === "smtp" ? sendViaSmtp(message) : sendViaResend(message);
}

/**
 * Renders a template, enforces idempotency, sends via the configured provider, and logs to email_logs.
 * Returns { ok, status, duplicate?, providerId?, error?, logId? }.
 */
export async function sendTemplatedEmail({
  templateKey,
  to,
  variables = {},
  from = process.env.EMAIL_FROM || DEFAULT_EMAIL_FROM,
  replyTo,
  attachments,
  reference = null,
  idempotencyKey = null,
  metadata = {},
  // Variable names holding one-time secrets (e.g. a password-reset action_url).
  // They are never written to email_logs, and such emails are not auto-retried
  // because a retry could not rebuild the link.
  redactVariables = [],
  // { name, title, email } of the staff member sending a personal reply.
  signature = null,
  // Extra email headers, e.g. List-Unsubscribe for newsletters.
  headers,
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

  const rendered = renderEmailTemplate(template, variables, { brand: await getEmailBrand(), signature });
  const delivery = await sendRawEmail({
    from,
    to,
    subject: rendered.subject,
    text: rendered.text,
    html: rendered.html,
    replyTo,
    attachments,
    headers,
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
            // Signature and reply-to let a retry rebuild a personal reply exactly.
            metadata: { ...metadata, variables: loggedVariables, ...(signature ? { signature } : {}), ...(replyTo ? { replyTo } : {}) },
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
  const from = process.env.EMAIL_FROM || DEFAULT_EMAIL_FROM;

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
    const rendered = renderEmailTemplate(template, row.metadata?.variables ?? {}, { brand: await getEmailBrand(), signature: row.metadata?.signature ?? null });
    const scrubbedMetadata = {
      ...(row.metadata ?? {}),
      variables: { ...(row.metadata?.variables ?? {}), message_body: undefined },
    };
    const res = await sendRawEmail({ from, to: row.recipient, subject: rendered.subject, text: rendered.text, html: rendered.html, replyTo: row.metadata?.replyTo });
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
