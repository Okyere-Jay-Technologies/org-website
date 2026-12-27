/**
 * Backward-compatible email helpers delegating to the centralized email service.
 */
import { sendRawEmail } from "./email/service";
import { escapeHtml, wrapEmailHtml } from "./email/templates";

export async function sendEmail(options) {
  const res = await sendRawEmail(options);
  // Preserve historical dev behavior ONLY when callers specifically expect non-fatal send:
  // callers should inspect `res.status` ('accepted' | 'skipped_unconfigured' | 'retrying' | 'failed').
  return res;
}

export function contactEmailBody({ name, email, subject, message, reference }) {
  const displaySubject = subject || "(no subject)";
  const text = [
    "New message from the contact form",
    reference ? `Reference: ${reference}` : null,
    "",
    `Name:    ${name}`,
    `Email:   ${email}`,
    `Subject: ${displaySubject}`,
    "",
    "Message:",
    message,
  ]
    .filter((line) => line !== null)
    .join("\n");

  const bodyHtml = `<p><strong>Name:</strong> ${escapeHtml(name)}<br/><strong>Email:</strong> ${escapeHtml(email)}<br/><strong>Subject:</strong> ${escapeHtml(displaySubject)}</p><p>${escapeHtml(message).replace(/\n/g, "<br/>")}</p>`;
  const html = wrapEmailHtml({ title: reference ? `Contact enquiry (${reference})` : "Contact enquiry", eyebrow: ["Enquiries", reference].filter(Boolean).join(" \u00b7 "), bodyHtml });
  return { text, html };
}

export function contactAckBody({ name, siteName, email, reference }) {
  const text = [
    `Hi ${name},`,
    "",
    `Thank you for your message.${reference ? ` Your reference is ${reference}.` : ""} We have received it and will be in touch soon.`,
    "",
    `– ${siteName}`,
    `${email}`,
  ].join("\n");
  return { text };
}
