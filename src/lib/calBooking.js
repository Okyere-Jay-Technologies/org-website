/**
 * Cal.com booking links with the client's details filled in. Cal.com reads `name`, `email` and
 * `notes` from the booking page address, so the client (or a staff member booking for them) only
 * has to pick a time. Pure and browser-safe: used by the admin page and the invitation API.
 */
export const CAL_LINK_RE = /^[a-z0-9_-]+(\/[a-z0-9_-]+)?$/i;
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function calBookingUrl(calLink, { name, email, notes } = {}) {
  if (!CAL_LINK_RE.test(String(calLink ?? ""))) return "";
  const params = new URLSearchParams();
  if (name) params.set("name", String(name).slice(0, 120));
  if (email && EMAIL_RE.test(email)) params.set("email", String(email).slice(0, 200));
  if (notes) params.set("notes", String(notes).slice(0, 500));
  const query = params.toString();
  return `https://cal.com/${calLink}${query ? `?${query}` : ""}`;
}

/** Validates the "book a call with a client" form. Returns { name, email, note, reference } or { error }. */
export function cleanCallInvite(input = {}) {
  const name = String(input.name ?? "").replace(/[\r\n]+/g, " ").trim().slice(0, 120);
  const email = String(input.email ?? "").trim().toLowerCase();
  const note = String(input.note ?? "").trim();
  const reference = String(input.reference ?? "").trim();
  if (name.length < 2) return { error: "Enter the client's name." };
  if (!EMAIL_RE.test(email) || email.length > 200) return { error: "Enter a valid email address." };
  if (note.length > 1000) return { error: "Keep the note under 1,000 characters." };
  if (reference && !/^[A-Z0-9-]{3,40}$/i.test(reference)) return { error: "Invalid reference." };
  return { name, email, note, reference };
}

const ISO_UTC_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{3})?)?Z$/;

/** Validates a change to a booking. Returns { action, start?, reason } or { error }. */
export function cleanBookingChange(body = {}, now = Date.now()) {
  const action = body.action;
  if (action !== "reschedule" && action !== "cancel") return { error: "Unknown action." };
  const reason = String(body.reason ?? "").replace(/[\r\n]+/g, " ").trim().slice(0, 300);
  if (action === "cancel") return { action, reason };
  const start = String(body.start ?? "");
  const at = Date.parse(start);
  if (!ISO_UTC_RE.test(start) || !Number.isFinite(at) || at < now || at > now + 90 * 86_400_000) return { error: "Choose a free time from the list." };
  return { action, start: new Date(at).toISOString(), reason };
}
