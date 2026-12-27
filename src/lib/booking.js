/**
 * Cal.com webhook helpers (pure, no path aliases; unit-tested).
 *
 * Cal.com signs each webhook with HMAC-SHA256 of the raw request body using the secret set on
 * the webhook, sent as a hex digest in the `x-cal-signature-256` header.
 */
import { createHmac, timingSafeEqual } from "node:crypto";

export const BOOKING_EVENTS = {
  BOOKING_CREATED: "confirmed",
  BOOKING_RESCHEDULED: "rescheduled",
  BOOKING_CANCELLED: "cancelled",
};

/** Constant-time check of the Cal.com signature. Returns false for any missing input. */
export function verifyCalSignature(rawBody, signature, secret) {
  if (!secret || !signature || typeof rawBody !== "string") return false;
  const expected = createHmac("sha256", secret).update(rawBody, "utf8").digest("hex");
  const given = String(signature).trim().toLowerCase().replace(/^sha256=/, "");
  if (!/^[a-f0-9]{64}$/.test(given)) return false;
  return timingSafeEqual(Buffer.from(expected, "hex"), Buffer.from(given, "hex"));
}

const clip = (value, max) => (typeof value === "string" ? value.replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, max) : null);
const isoOrNull = (value) => {
  const date = new Date(value);
  return value && !Number.isNaN(date.getTime()) ? date.toISOString() : null;
};

/**
 * Normalises a Cal.com webhook body into a booking row, or returns null for events we ignore
 * (pings, meeting started/ended, etc.).
 */
export function parseCalEvent(body) {
  const kind = BOOKING_EVENTS[body?.triggerEvent];
  const p = body?.payload;
  if (!kind || !p || typeof p !== "object") return null;
  const uid = clip(p.uid, 120);
  if (!uid) return null;
  const attendee = Array.isArray(p.attendees) ? p.attendees[0] ?? {} : {};
  const location = clip(typeof p.location === "string" ? p.location : p.videoCallData?.url, 300);
  const rescheduledFrom = clip(p.rescheduleUid ?? p.fromReschedule, 120);
  // A moved call is a live booking at its new time ("confirmed"); only the slot it replaced
  // (rescheduledFrom) is marked "rescheduled". `kind` still says what happened, for alerts.
  const status = kind === "rescheduled" && rescheduledFrom !== uid ? "confirmed" : kind;
  return {
    event: body.triggerEvent,
    kind,
    row: {
      cal_uid: uid,
      status,
      title: clip(p.title, 200),
      start_time: isoOrNull(p.startTime),
      end_time: isoOrNull(p.endTime),
      attendee_name: clip(attendee.name, 120),
      attendee_email: clip(attendee.email, 254)?.toLowerCase() ?? null,
      attendee_timezone: clip(attendee.timeZone, 60),
      notes: clip(p.additionalNotes ?? p.description ?? p.responses?.notes?.value, 2000),
      location,
    },
    rescheduledFrom,
  };
}

/** Human-readable start time for emails and notifications, in the company's time zone. */
export function formatBookingTime(iso, timeZone = "Africa/Accra") {
  if (!iso) return "time to be confirmed";
  // dateStyle/timeStyle cannot be combined with timeZoneName, so list the parts explicitly.
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone,
    timeZoneName: "short",
  }).format(new Date(iso));
}
