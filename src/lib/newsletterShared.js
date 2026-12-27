/**
 * Newsletter rules shared by the browser form and the API. Pure and browser-safe (no Node imports).
 */
export const NEWSLETTER_TOPICS = [
  { key: "jobs", label: "Job openings" },
  { key: "news", label: "Company news" },
  { key: "insights", label: "Insights & articles" },
];
export const TOPIC_KEYS = NEWSLETTER_TOPICS.map((t) => t.key);
export const CONSENT_TEXT =
  "I agree to receive emails from OKYERE JAY TECHNOLOGIES about the topics I chose. I can unsubscribe at any time with one click.";
/** Where the pop-up never shows (legal and transactional pages). */
export const POPUP_SKIP_PATHS = [/^\/privacy/, /^\/terms/, /^\/newsletter/, /^\/login/, /^\/admin/, /^\/book/];
export const POPUP_DISMISS_DAYS = 30;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Validates a sign-up. Returns { email, name, topics } or { error }. */
export function cleanSubscribe(input = {}) {
  const email = String(input.email ?? "").trim().toLowerCase();
  const name = String(input.name ?? "").replace(/[\r\n<>]+/g, " ").trim().slice(0, 120);
  const raw = Array.isArray(input.topics) ? input.topics : TOPIC_KEYS;
  const topics = [...new Set(raw.map(String))].filter((t) => TOPIC_KEYS.includes(t));
  if (!EMAIL_RE.test(email) || email.length > 254) return { error: "Please enter a valid email address." };
  if (!topics.length) return { error: "Choose at least one topic." };
  if (input.consent !== true) return { error: "Please tick the box to agree to receive our emails." };
  return { email, name, topics };
}

/** Validates a campaign from the admin. Returns the clean campaign or { error }. */
export function cleanCampaign(input = {}) {
  const subject = String(input.subject ?? "").replace(/[\r\n]+/g, " ").trim().slice(0, 200);
  const body = String(input.body ?? "").trim();
  const topic = ["all", ...TOPIC_KEYS].includes(input.topic) ? input.topic : "all";
  const actionLabel = String(input.actionLabel ?? "").replace(/[\r\n]+/g, " ").trim().slice(0, 60);
  const actionUrl = String(input.actionUrl ?? "").trim();
  if (subject.length < 2) return { error: "Add a subject." };
  if (body.length < 2) return { error: "Write the message." };
  if (body.length > 20000) return { error: "Keep the message under 20,000 characters." };
  if (actionUrl && !/^https:\/\/[^\s"'<>]+$/i.test(actionUrl)) return { error: "The button link must start with https://" };
  if (actionUrl && !actionLabel) return { error: "Add a label for the button." };
  return { subject, body, topic, actionLabel: actionUrl ? actionLabel : "", actionUrl };
}
