/**
 * Email delivery via the Resend REST API.
 * We call the API directly with fetch so the Resend SDK is not needed.
 * Returns { ok: true } or { ok: false, error: string }.
 */

const RESEND_URL = "https://api.resend.com/emails";

/**
 * Send a single email.
 * @param {{ from: string, to: string | string[], subject: string, text: string, html?: string, replyTo?: string }} options
 */
export async function sendEmail({ from, to, subject, text, html, replyTo, attachments }) {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    // In development without a key, log to the console rather than throw.
    console.warn("[email] RESEND_API_KEY not set, skipping send. Would have sent:", { to, subject });
    return { ok: true };
  }
  try {
    const body = { from, to: Array.isArray(to) ? to : [to], subject, text };
    if (html) body.html = html;
    if (replyTo) body.reply_to = replyTo;
    if (attachments?.length) body.attachments = attachments;
    const res = await fetch(RESEND_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      return { ok: false, error: data.message ?? `Resend error ${res.status}` };
    }
    return { ok: true };
  } catch (error) {
    return { ok: false, error: error.message ?? "Network error" };
  }
}

/** Plain-text and simple HTML templates for the contact form. */
export function contactEmailBody({ name, email, subject, message }) {
  const displaySubject = subject || "(no subject)";
  const text = [
    `New message from the contact form`,
    ``,
    `Name:    ${name}`,
    `Email:   ${email}`,
    `Subject: ${displaySubject}`,
    ``,
    `Message:`,
    message,
  ].join("\n");

  const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\n/g, "<br>");
  const html = `
<p><strong>New message from the contact form</strong></p>
<table>
  <tr><td><strong>Name</strong></td><td>${esc(name)}</td></tr>
  <tr><td><strong>Email</strong></td><td><a href="mailto:${esc(email)}">${esc(email)}</a></td></tr>
  <tr><td><strong>Subject</strong></td><td>${esc(displaySubject)}</td></tr>
</table>
<p><strong>Message:</strong><br>${esc(message)}</p>`.trim();

  return { text, html };
}

/** Acknowledgment email sent to the person who submitted the form. */
export function contactAckBody({ name, siteName, email }) {
  const text = [
    `Hi ${name},`,
    ``,
    `Thank you for your message. We have received it and will be in touch soon.`,
    ``,
    `– ${siteName}`,
    `${email}`,
  ].join("\n");
  return { text };
}
