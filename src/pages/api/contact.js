/**
 * POST /api/contact
 * Validates contact enquiry, generates reference number, persists with idempotency,
 * sends branded acknowledgement + admin alert emails via the centralized email service,
 * and emits an in-app notification for staff.
 */
import { guardPost } from "@/lib/apiGuard";
import { sendTemplatedEmail } from "@/lib/email/service";
import { createNotification } from "@/lib/notifications";
import { rateLimit } from "@/lib/rateLimit";
import { generateReference, makeIdempotencyKey } from "@/lib/security";
import { contactMessages } from "@/lib/supabase/cms";
import { getSupabaseAdminClient } from "@/lib/supabase/server";
import { clientIp, verifyTurnstile } from "@/lib/turnstile";
import { validateContact } from "@/lib/validation";
import { DEFAULT_EMAIL_FROM } from "@/lib/email/templates";

const limiter = rateLimit({ name: "contact", window: 60_000, max: 5 });

export default async function handler(req, res) {
  if (!guardPost(req, res)) return;
  if (!(await limiter.consume(req, res))) {
    return res.status(429).json({ error: "Too many requests. Please try again in a minute." });
  }

  // Honeypot field check (bots fill hidden fields).
  if (req.body?.website) return res.status(200).json({ ok: true });

  const result = validateContact(req.body);
  if (!result.ok) return res.status(422).json({ errors: result.errors });

  const turnstile = await verifyTurnstile(req.body["cf-turnstile-response"], { action: "contact", remoteip: clientIp(req) });
  if (!turnstile.ok) return res.status(422).json({ errors: { form: turnstile.error } });

  const { name, email, subject, message } = result.fields;
  const from = process.env.EMAIL_FROM || DEFAULT_EMAIL_FROM;
  const to = process.env.CONTACT_TO ?? "hello@okyerejayconsult.tech";
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.okyerejayconsult.tech";

  const bucket = Math.floor(Date.now() / (5 * 60_000));
  const idempBase = req.headers["x-idempotency-key"]
    ? String(req.headers["x-idempotency-key"]).slice(0, 64)
    : makeIdempotencyKey("contact", email, subject, message, bucket);
  const reference = generateReference("MSG");

  let saved = false;
  if (getSupabaseAdminClient()) {
    const { error: dbError } = await contactMessages
      .insert({ name, email, subject: subject || null, message, status: "new", reference })
      .catch((err) => ({ error: err }));
    if (dbError) console.error("[contact] db error", dbError.message ?? dbError);
    else saved = true;
  }

  const vars = {
    user_name: name,
    user_email: email,
    subject: subject || "General enquiry",
    message_body: message,
    message_reference: reference,
    support_email: to,
    action_url: `${siteUrl}/admin/messages`,
  };

  const adminAlert = await sendTemplatedEmail({
    templateKey: "contact_admin_alert",
    to,
    from,
    replyTo: email,
    reference,
    idempotencyKey: `${idempBase}:admin`,
    variables: vars,
  });

  const ack = await sendTemplatedEmail({
    templateKey: "contact_acknowledgement",
    to: email,
    from,
    reference,
    idempotencyKey: `${idempBase}:ack`,
    variables: { ...vars, action_url: siteUrl },
  }).catch(() => ({ ok: false, status: "failed" }));

  await createNotification({
    targetRole: "admin",
    type: "contact",
    title: `New enquiry from ${name}`,
    body: `${reference} — ${subject || "General enquiry"}`,
    link: "/admin/messages",
    dedupeKey: `contact-${idempBase}`,
  });

  if (!adminAlert.ok && !saved && adminAlert.status !== "skipped_unconfigured") {
    return res.status(500).json({ error: "Could not send your message. Please try again or email us directly." });
  }

  return res.status(200).json({
    ok: true,
    reference,
    emailStatus: adminAlert.status,
    acknowledgementStatus: ack.status,
    saved,
  });
}

export const config = { api: { bodyParser: { sizeLimit: "50kb" } } };
