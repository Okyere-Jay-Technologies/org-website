/**
 * Server-only Cal.com API v2 client (needs CAL_API_KEY): free slots and bookings for the company's
 * booking event (Company profile > Online booking, e.g. "johnokyere/15m"). The key never reaches the
 * browser. Cal.com sends the client the calendar invite and video link; the webhook then records the
 * booking in Call bookings like any other.
 */
import { CAL_LINK_RE } from "@/lib/calBooking";

const API = "https://api.cal.com/v2";
export const CAL_TIME_ZONE = "Africa/Accra";

export function calApiEnabled() {
  return /^cal_[A-Za-z0-9_]{10,}$/.test(process.env.CAL_API_KEY ?? "");
}

function eventOf(calLink) {
  if (!CAL_LINK_RE.test(String(calLink ?? "")) || !calLink.includes("/")) return null;
  const [username, eventTypeSlug] = calLink.split("/");
  return { username, eventTypeSlug };
}

async function calFetch(path, { version, method = "GET", body } = {}) {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: { Authorization: `Bearer ${process.env.CAL_API_KEY}`, "cal-api-version": version, ...(body ? { "Content-Type": "application/json" } : {}) },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(15_000),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message = json?.error?.message || json?.message || `Cal.com returned ${res.status}`;
    return { error: String(message).slice(0, 300), status: res.status };
  }
  return { data: json?.data };
}

/** Free start times for the next `days` days: { "2026-12-30": ["2026-12-30T09:00:00.000Z", ...], ... }. */
export async function getFreeSlots(calLink, { days = 14 } = {}) {
  const event = eventOf(calLink);
  if (!event) return { error: "The booking event must look like username/event (Company profile > Online booking)." };
  const start = new Date().toISOString().slice(0, 10);
  const end = new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);
  const q = new URLSearchParams({ ...event, start, end, timeZone: CAL_TIME_ZONE });
  const { data, error } = await calFetch(`/slots?${q}`, { version: "2024-09-04" });
  if (error) return { error };
  const slots = {};
  for (const [day, list] of Object.entries(data ?? {})) {
    const starts = (list ?? []).map((s) => new Date(s.start).toISOString()).filter((iso) => new Date(iso).getTime() > Date.now());
    if (starts.length) slots[day] = starts;
  }
  return { slots };
}

/** Books `start` (ISO, must be a free slot) for the client. Returns { booking: { uid, start } } or { error }. */
export async function createCalBooking(calLink, { start, name, email, notes }) {
  const event = eventOf(calLink);
  if (!event) return { error: "The booking event is not set up." };
  const { data, error } = await calFetch("/bookings", {
    version: "2024-08-13",
    method: "POST",
    body: {
      start,
      ...event,
      attendee: { name, email, timeZone: CAL_TIME_ZONE, language: "en" },
      ...(notes ? { bookingFieldsResponses: { notes } } : {}),
      metadata: { source: "ojt-admin" },
    },
  });
  if (error) return { error };
  return { booking: { uid: data?.uid, start: data?.start } };
}

const UID_RE = /^[A-Za-z0-9_-]{6,80}$/;

/** Moves a booking to a new free `start` (ISO). Cal.com emails the guest and returns the new booking. */
export async function rescheduleCalBooking(uid, { start, reason }) {
  if (!UID_RE.test(String(uid ?? ""))) return { error: "This booking has no Cal.com id." };
  const { data, error } = await calFetch(`/bookings/${encodeURIComponent(uid)}/reschedule`, {
    version: "2024-08-13",
    method: "POST",
    body: { start, ...(reason ? { reschedulingReason: reason } : {}) },
  });
  if (error) return { error };
  return { booking: { uid: data?.uid, start: data?.start } };
}

/** Cancels a booking; Cal.com emails the guest with the reason. */
export async function cancelCalBooking(uid, { reason }) {
  if (!UID_RE.test(String(uid ?? ""))) return { error: "This booking has no Cal.com id." };
  const { error } = await calFetch(`/bookings/${encodeURIComponent(uid)}/cancel`, {
    version: "2024-08-13",
    method: "POST",
    body: { cancellationReason: reason || "Cancelled by our team" },
  });
  return error ? { error } : { ok: true };
}

/** The video link of a booking (read-only). Returns { meetingUrl } or { error }. */
export async function getCalMeetingUrl(uid) {
  if (!UID_RE.test(String(uid ?? ""))) return { error: "This booking has no Cal.com id." };
  const { data, error } = await calFetch(`/bookings/${encodeURIComponent(uid)}`, { version: "2024-08-13" });
  if (error) return { error };
  const url = [data?.meetingUrl, data?.location].find((v) => /^https:\/\/[^\s]+$/.test(String(v ?? "")));
  return { meetingUrl: url ?? null };
}
