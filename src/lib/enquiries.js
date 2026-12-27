/**
 * Enquiry conversations shared by the API and the admin page (pure, browser-safe).
 * A conversation started by staff ("New email") is stored as an enquiry whose message is
 * STAFF_STARTED_NOTE, so the thread shows who started it and emails never quote it back.
 */
export const STAFF_STARTED_NOTE = "Conversation started by our team from the dashboard.";
export const isStaffStarted = (message) => String(message?.message ?? "") === STAFF_STARTED_NOTE;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Validates a new email to a client. Returns { name, email, subject, body } or { error }. */
export function cleanCompose(input = {}) {
  const name = String(input.name ?? "").replace(/[\r\n<>]+/g, " ").trim().slice(0, 120);
  const email = String(input.email ?? "").trim().toLowerCase();
  const subject = String(input.subject ?? "").replace(/[\r\n]+/g, " ").trim().slice(0, 160);
  const body = String(input.body ?? "").replace(/\r\n/g, "\n").trim();
  if (name.length < 2) return { error: "Enter the client's name." };
  if (!EMAIL_RE.test(email) || email.length > 254) return { error: "Enter a valid email address." };
  if (subject.length < 2) return { error: "Add a subject." };
  if (body.length < 2) return { error: "Write the message." };
  if (body.length > 10000) return { error: "Messages are limited to 10,000 characters." };
  return { name, email, subject, body };
}
