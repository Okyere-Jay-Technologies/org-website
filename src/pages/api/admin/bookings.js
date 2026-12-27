/**
 * GET  /api/admin/bookings (contacts.view): calls booked through Cal.com, newest first.
 * POST /api/admin/bookings (contacts.reply or contacts.edit): invite a client to book a call. Emails
 *      them a Cal.com link with their name and email filled in, in the company template signed by the
 *      sender. When sent from an enquiry, the invitation is added to that conversation. The booking
 *      itself arrives through the Cal.com webhook like any other.
 *      With { start } (and CAL_API_KEY set) it books that free slot directly through the Cal.com API
 *      instead; Cal.com then sends the client the calendar invite.
 * GET  /api/admin/bookings?meeting=<id> (contacts.view): the call's video link, read from Cal.com.
 * GET  /api/admin/bookings?slots=1 (contacts.reply or contacts.edit): free slots for the next 14 days.
 * PATCH {id, action: "reschedule", start, reason?} | {id, action: "cancel", reason?} (contacts.reply or
 *      contacts.edit, needs CAL_API_KEY): changes the call in Cal.com, which emails the guest. The row
 *      is looked up by our id (the Cal.com uid never comes from the browser); its status is updated at
 *      once and the webhook then records the moved booking.
 */
import { requireApiPermission } from "@/lib/supabase/auth";
import { bookings, logAudit } from "@/lib/supabase/cms";
import { sendTemplatedEmail } from "@/lib/email/service";
import { getSupabaseAdminClient } from "@/lib/supabase/server";
import { getSite } from "@/lib/content";
import { guardPost } from "@/lib/apiGuard";
import { isCrossSiteWrite } from "@/lib/requestOrigin";
import { rateLimit } from "@/lib/rateLimit";
import { calBookingUrl, cleanBookingChange, cleanCallInvite } from "@/lib/calBooking";
import { calApiEnabled, cancelCalBooking, createCalBooking, getCalMeetingUrl, getFreeSlots, rescheduleCalBooking } from "@/lib/calApi";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const inviteLimiter = rateLimit({ name: "call-invite", window: 60 * 60_000, max: 30 });
const changeLimiter = rateLimit({ name: "call-change", window: 60 * 60_000, max: 30 });
const accraTime = (at) => new Intl.DateTimeFormat("en-GB", { dateStyle: "full", timeStyle: "short", timeZone: "Africa/Accra" }).format(new Date(at));

async function changeBooking(req, res) {
  if (parseInt(req.headers["content-length"] ?? "0", 10) > 4 * 1024) return res.status(413).json({ error: "Request too large." });
  if (isCrossSiteWrite(req)) return res.status(403).json({ error: "Cross-site request refused." });
  const session = await requireApiPermission(req, res, ["contacts.reply", "contacts.edit"]);
  if (!session) return;
  if (!calApiEnabled()) return res.status(400).json({ error: "Changing calls from here needs CAL_API_KEY." });
  if (!(await changeLimiter.consume(req, null, session.user.id))) return res.status(429).json({ error: "Too many changes in the last hour. Please try again later." });
  const id = req.body?.id;
  if (typeof id !== "string" || !UUID_RE.test(id)) return res.status(400).json({ error: "id required" });
  const change = cleanBookingChange(req.body ?? {});
  if (change.error) return res.status(400).json({ error: change.error });

  const db = getSupabaseAdminClient();
  const { data: row } = await db.from("bookings").select("id, cal_uid, status, start_time, attendee_email").eq("id", id).maybeSingle();
  if (!row) return res.status(404).json({ error: "Booking not found." });
  if (row.status !== "confirmed") return res.status(409).json({ error: `This call is already ${row.status}.` });
  if (new Date(row.start_time).getTime() < Date.now() - 60 * 60_000) return res.status(409).json({ error: "This call is in the past." });

  const result = change.action === "cancel" ? await cancelCalBooking(row.cal_uid, change) : await rescheduleCalBooking(row.cal_uid, change);
  if (result.error) {
    await logAudit({ user: session.user, role: session.role, action: `call_${change.action}_failed`, table: "bookings", recordId: row.id, summary: result.error.slice(0, 200) });
    return res.status(502).json({ error: `Cal.com could not ${change.action} the call: ${result.error}` });
  }
  const status = change.action === "cancel" ? "cancelled" : "rescheduled";
  await db.from("bookings").update({ status, updated_at: new Date().toISOString() }).eq("id", row.id);
  await logAudit({
    user: session.user,
    role: session.role,
    action: `call_${change.action}`,
    table: "bookings",
    recordId: row.id,
    summary: change.action === "cancel" ? `cancelled${change.reason ? `: ${change.reason}` : ""}`.slice(0, 200) : `moved to ${change.start} (${result.booking?.uid ?? ""})`,
  });
  return res.json({ ok: true, status, when: change.start ? accraTime(change.start) : null, uid: result.booking?.uid ?? null });
}

export default async function handler(req, res) {
  if (req.method === "GET" && req.query.slots) {
    const session = await requireApiPermission(req, res, ["contacts.reply", "contacts.edit"]);
    if (!session) return;
    if (!calApiEnabled()) return res.status(400).json({ error: "Direct booking needs CAL_API_KEY." });
    const booking = (await getSite().catch(() => null))?.booking ?? {};
    const { slots, error } = await getFreeSlots(booking.calLink);
    if (error) return res.status(502).json({ error: `Could not load free times: ${error}` });
    res.setHeader("Cache-Control", "no-store");
    return res.json({ slots });
  }
  if (req.method === "GET" && typeof req.query.meeting === "string") {
    const session = await requireApiPermission(req, res, "contacts.view");
    if (!session) return;
    if (!UUID_RE.test(req.query.meeting) || !calApiEnabled()) return res.json({ meetingUrl: null });
    const { data: row } = await getSupabaseAdminClient().from("bookings").select("cal_uid").eq("id", req.query.meeting).maybeSingle();
    const { meetingUrl = null } = row ? await getCalMeetingUrl(row.cal_uid) : {};
    res.setHeader("Cache-Control", "no-store");
    return res.json({ meetingUrl });
  }
  if (req.method === "GET") {
    const session = await requireApiPermission(req, res, "contacts.view");
    if (!session) return;
    const { data, error } = await bookings.list();
    if (error) return res.status(500).json({ error: error.message });
    return res.json(data ?? []);
  }
  if (req.method === "PATCH") return changeBooking(req, res);
  if (req.method !== "POST") {
    res.setHeader("Allow", "GET,POST,PATCH");
    return res.status(405).json({ error: "Method not allowed" });
  }
  if (!guardPost(req, res, { maxBytes: 8 * 1024 })) return;
  if (isCrossSiteWrite(req)) return res.status(403).json({ error: "Cross-site request refused." });
  const session = await requireApiPermission(req, res, ["contacts.reply", "contacts.edit"]);
  if (!session) return;
  if (!(await inviteLimiter.consume(req, null, session.user.id))) {
    return res.status(429).json({ error: "Too many invitations in the last hour. Please try again later." });
  }

  const invite = cleanCallInvite(req.body ?? {});
  if (invite.error) return res.status(400).json({ error: invite.error });
  const site = await getSite().catch(() => null);
  const booking = site?.booking ?? {};
  const actionUrl = booking.enabled ? calBookingUrl(booking.calLink, { name: invite.name, email: invite.email, notes: invite.reference ? `Ref ${invite.reference}` : "" }) : "";
  if (!actionUrl) return res.status(400).json({ error: "Online booking is switched off. Turn it on under Company profile > Online booking." });

  const db = getSupabaseAdminClient();
  const messageId = typeof req.body?.messageId === "string" && UUID_RE.test(req.body.messageId) ? req.body.messageId : null;
  const senderName = session.profile?.full_name || session.user.email;

  // Direct booking: a chosen free slot, booked through the Cal.com API.
  if (req.body?.start !== undefined) {
    const start = String(req.body.start);
    const at = Date.parse(start);
    if (!calApiEnabled()) return res.status(400).json({ error: "Direct booking needs CAL_API_KEY." });
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{3})?)?Z$/.test(start) || !Number.isFinite(at) || at < Date.now() || at > Date.now() + 90 * 86_400_000) {
      return res.status(400).json({ error: "Choose a free time from the list." });
    }
    const notes = [invite.reference ? `Ref ${invite.reference}` : "", invite.note].filter(Boolean).join(" — ").slice(0, 900);
    const { booking: made, error: calError } = await createCalBooking(booking.calLink, { start: new Date(at).toISOString(), name: invite.name, email: invite.email, notes });
    if (calError) {
      await logAudit({ user: session.user, role: session.role, action: "call_book_failed", table: "bookings", recordId: messageId, summary: calError.slice(0, 200) });
      return res.status(502).json({ error: `Cal.com could not book that time: ${calError}` });
    }
    const whenText = new Intl.DateTimeFormat("en-GB", { dateStyle: "full", timeStyle: "short", timeZone: "Africa/Accra" }).format(new Date(at));
    if (messageId && db) {
      await db.from("contact_replies").insert({
        message_id: messageId,
        sender_id: session.user.id,
        sender_name: senderName.slice(0, 120),
        sender_email: session.user.email,
        recipient: invite.email,
        subject: `Call booked for ${whenText} (GMT)`.slice(0, 200),
        body: `Call booked for ${whenText} (GMT). Cal.com sent the calendar invite and video link.${invite.note ? `\n\n${invite.note}` : ""}`,
        email_status: "accepted",
      });
      await db.from("contact_messages").update({ status: "replied", reviewed_by: session.user.id }).eq("id", messageId);
    }
    await logAudit({ user: session.user, role: session.role, action: "call_book", table: "bookings", recordId: messageId, summary: `${invite.reference || "no ref"} ${made?.uid ?? ""} ${new Date(at).toISOString()}` });
    return res.status(201).json({ ok: true, booked: true, uid: made?.uid ?? null, start: new Date(at).toISOString(), when: whenText });
  }

  const teamInbox = process.env.CONTACT_TO || "hello@okyerejayconsult.tech";
  const mail = await sendTemplatedEmail({
    templateKey: "call_invitation",
    to: invite.email,
    replyTo: teamInbox,
    reference: invite.reference || undefined,
    signature: { name: senderName, title: session.profile?.job_title || "", email: teamInbox },
    metadata: { kind: "call_invitation", message_id: messageId },
    variables: {
      user_name: invite.name.split(" ")[0] || invite.name,
      user_email: invite.email,
      message_body: invite.note,
      message_reference: invite.reference,
      reference_suffix: invite.reference ? ` [${invite.reference}]` : "",
      action_url: actionUrl,
    },
  });
  const status = mail?.status ?? "failed";

  if (messageId && db) {
    await db.from("contact_replies").insert({
      message_id: messageId,
      sender_id: session.user.id,
      sender_name: senderName.slice(0, 120),
      sender_email: session.user.email,
      recipient: invite.email,
      subject: (mail?.subject || "Book a call").slice(0, 200),
      body: `Invitation to book a call.${invite.note ? `\n\n${invite.note}` : ""}`,
      email_status: status.slice(0, 20),
      email_log_id: mail?.logId ?? null,
    });
    if (mail?.ok || status === "retrying") await db.from("contact_messages").update({ status: "replied", reviewed_by: session.user.id }).eq("id", messageId);
  }
  await logAudit({ user: session.user, role: session.role, action: "call_invite", table: "bookings", recordId: messageId, summary: `${invite.reference || "no ref"} email ${status}` });

  if (!mail?.ok && status !== "retrying") return res.status(502).json({ error: `The invitation was not sent (${mail?.error || status}).` });
  return res.status(201).json({ ok: true, emailStatus: status, bookingUrl: actionUrl });
}
