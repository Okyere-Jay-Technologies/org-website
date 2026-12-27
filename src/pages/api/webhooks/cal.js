/**
 * POST /api/webhooks/cal
 * Receives Cal.com booking webhooks (created, rescheduled, cancelled), verifies the HMAC
 * signature, stores the booking, alerts the team by email and adds a dashboard notification.
 *
 * Set up in Cal.com: Settings > Developer > Webhooks > New, URL https://<site>/api/webhooks/cal,
 * events Booking Created / Rescheduled / Cancelled, and a secret equal to CAL_WEBHOOK_SECRET.
 * Cal.com itself emails the guest and the organiser; this adds the company inbox and the admin.
 */
import { formatBookingTime, parseCalEvent, verifyCalSignature } from "@/lib/booking";
import { sendTemplatedEmail } from "@/lib/email/service";
import { createNotification } from "@/lib/notifications";
import { bookings } from "@/lib/supabase/cms";
import { getSupabaseAdminClient } from "@/lib/supabase/server";
import { DEFAULT_EMAIL_FROM } from "@/lib/email/templates";

const MAX_BODY = 64 * 1024;

function readRawBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY) {
        reject(Object.assign(new Error("Payload too large"), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

const LABELS = { confirmed: "Call booked", rescheduled: "Call rescheduled", cancelled: "Call cancelled" };

/** One structured line per request (no names, emails or secrets) so deliveries show in the runtime logs. */
function logOutcome(outcome, extra = {}) {
  console.log(JSON.stringify({ tag: "cal-webhook", outcome, ...extra }));
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const secret = process.env.CAL_WEBHOOK_SECRET;
  if (!secret) {
    logOutcome("not_configured");
    return res.status(503).json({ error: "Booking webhook is not configured." });
  }

  let raw;
  try {
    raw = await readRawBody(req);
  } catch (error) {
    logOutcome("bad_body", { status: error.status ?? 400 });
    return res.status(error.status ?? 400).json({ error: error.message });
  }

  if (!verifyCalSignature(raw, req.headers["x-cal-signature-256"], secret)) {
    const sig = req.headers["x-cal-signature-256"];
    logOutcome("bad_signature", { signaturePresent: Boolean(sig), signatureLength: sig ? String(sig).length : 0, bytes: raw.length });
    return res.status(401).json({ error: "Invalid signature" });
  }

  let body;
  try {
    body = JSON.parse(raw);
  } catch {
    logOutcome("bad_json", { bytes: raw.length });
    return res.status(400).json({ error: "Invalid JSON" });
  }

  const parsed = parseCalEvent(body);
  // Pings and events we do not track are acknowledged so Cal.com does not retry them.
  const trigger = typeof body?.triggerEvent === "string" ? body.triggerEvent.slice(0, 40) : null;
  if (!parsed) {
    logOutcome("ignored", { trigger });
    return res.status(200).json({ ok: true, ignored: true });
  }

  const { row, event, kind, rescheduledFrom } = parsed;
  let saved = false;
  if (getSupabaseAdminClient()) {
    const { error } = await bookings.upsert(row).catch((err) => ({ error: err }));
    if (error) console.error("[cal-webhook] db error", error.message ?? error);
    else saved = true;
    if (rescheduledFrom && rescheduledFrom !== row.cal_uid) await bookings.markRescheduled(rescheduledFrom).catch(() => null);
  }

  const label = LABELS[kind] ?? LABELS[row.status];
  const when = formatBookingTime(row.start_time);
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.okyerejayconsult.tech";
  const to = process.env.CONTACT_TO ?? "hello@okyerejayconsult.tech";

  const alert = await sendTemplatedEmail({
    templateKey: "booking_admin_alert",
    to,
    from: process.env.EMAIL_FROM || DEFAULT_EMAIL_FROM,
    replyTo: row.attendee_email ?? undefined,
    reference: row.cal_uid,
    idempotencyKey: `cal:${row.cal_uid}:${event}`,
    variables: {
      user_name: row.attendee_name ?? "A visitor",
      user_email: row.attendee_email ?? "not given",
      subject: row.title ?? "Call",
      message_body: row.notes || "None",
      booking_status: label,
      booking_status_lower: label.replace(/^Call /, ""),
      booking_time: when,
      booking_location: row.location || "Video call (link in the calendar invite)",
      action_url: `${siteUrl}/admin/bookings`,
    },
  }).catch(() => ({ ok: false, status: "failed" }));

  await createNotification({
    targetRole: "admin",
    type: "booking",
    title: `${label}: ${row.attendee_name ?? "visitor"}`,
    body: when,
    link: "/admin/bookings",
    dedupeKey: `cal-${row.cal_uid}-${event}`,
  }).catch(() => null);

  logOutcome("processed", { trigger, status: row.status, saved, emailStatus: alert.status });
  return res.status(200).json({ ok: true, saved, emailStatus: alert.status });
}

export const config = { api: { bodyParser: false } };
