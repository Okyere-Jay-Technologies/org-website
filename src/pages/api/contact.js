/**
 * POST /api/contact
 * Validates the contact form, sends an email via Resend and acks the sender.
 * Rate-limited to 5 submissions per IP per 60 s.
 */
import { guardPost } from "@/lib/apiGuard";
import { contactAckBody, contactEmailBody, sendEmail } from "@/lib/email";
import { rateLimit } from "@/lib/rateLimit";
import { contactMessages } from "@/lib/supabase/cms";
import { getSupabaseAdminClient } from "@/lib/supabase/server";
import { verifyTurnstile } from "@/lib/turnstile";
import { validateContact } from "@/lib/validation";

const limiter = rateLimit({ window: 60_000, max: 5 });

export default async function handler(req, res) {
  if (!guardPost(req, res)) return;

  if (!limiter.check(req)) {
    return res.status(429).json({ error: "Too many requests. Please try again in a minute." });
  }

  const result = validateContact(req.body);
  if (!result.ok) {
    return res.status(422).json({ errors: result.errors });
  }

  const turnstile = await verifyTurnstile(req.body["cf-turnstile-response"]);
  if (!turnstile.ok) {
    return res.status(422).json({ errors: { form: turnstile.error } });
  }

  const { name, email, subject, message } = result.fields;
  const from = process.env.EMAIL_FROM ?? "noreply@okyerejayconsult.tech";
  const to = process.env.CONTACT_TO ?? "hello@okyerejayconsult.tech";
  const siteName = "OKYERE JAY TECHNOLOGIES";

  const { text, html } = contactEmailBody({ name, email, subject, message });

  // Persist to Supabase inbox when configured; never block email delivery on DB failures.
  let saved = false;
  if (getSupabaseAdminClient()) {
    const { error: dbError } = await contactMessages
      .insert({ name, email, subject: subject || null, message, status: "new" })
      .catch((err) => ({ error: err }));
    if (dbError) console.error("[contact] db error", dbError.message ?? dbError);
    else saved = true;
  }

  const send = await sendEmail({
    from,
    to,
    subject: subject ? `Contact: ${subject}` : `Contact form message from ${name}`,
    text,
    html,
    replyTo: email,
  });

  if (!send.ok && !saved) {
    console.error("[contact] send error", send.error);
    return res.status(500).json({ error: "Could not send your message. Please try again or email us directly." });
  }

  // Best-effort ack. If it fails we do not expose the error to the sender.
  const { text: ackText } = contactAckBody({ name, siteName, email: to });
  await sendEmail({ from, to: email, subject: `We received your message – ${siteName}`, text: ackText }).catch(
    () => null,
  );

  return res.status(200).json({ ok: true });
}

export const config = { api: { bodyParser: { sizeLimit: "50kb" } } };
