/**
 * Contact enquiries API with granular RBAC and audit logging.
 *
 * GET              list of enquiries (newest first)
 * GET ?id=…        one enquiry with its email replies (the conversation)
 * POST {id, body, subject?}  emails a reply to the client in the company template, signed by the
 *                  sender, with the enquiry's reference in the subject. Replies to that email go
 *                  to the team inbox. The reply is stored and the enquiry marked "replied".
 * POST {compose: true, name, email, subject, body}  starts a new conversation: emails the client
 *                  in the company template with a new reference and stores it as an enquiry.
 * PUT {id, status} change status. DELETE {id} delete (replies go with it).
 */
import { requireApiPermission } from "@/lib/supabase/auth";
import { contactMessages as repo, logAudit } from "@/lib/supabase/cms";
import { sendTemplatedEmail } from "@/lib/email/service";
import { getSupabaseAdminClient } from "@/lib/supabase/server";
import { isCrossSiteWrite } from "@/lib/requestOrigin";
import { rateLimit } from "@/lib/rateLimit";
import { generateReference } from "@/lib/security";
import { STAFF_STARTED_NOTE, cleanCompose, isStaffStarted } from "@/lib/enquiries";

const composeLimiter = rateLimit({ name: "compose-email", window: 60 * 60_000, max: 40 });

export const MESSAGE_STATUSES = ["new", "reviewed", "replied", "archived"];
const UUID_RE = /^[0-9a-f-]{36}$/i;

/** Trims and bounds a reply; returns { subject, body } or { error }. */
export function cleanReply({ subject, body }, message) {
  const text = String(body ?? "").replace(/\r\n/g, "\n").trim();
  if (text.length < 2) return { error: "Write a reply first." };
  if (text.length > 10000) return { error: "Replies are limited to 10,000 characters." };
  const ref = message.reference ? ` [${message.reference}]` : "";
  const base = String(subject ?? "").replace(/[\r\n]+/g, " ").trim() || `Re: ${message.subject || "your enquiry"}`;
  // The reference always stays in the subject so the thread can be matched.
  const withRef = message.reference && !base.includes(message.reference) ? `${base}${ref}` : base;
  return { subject: withRef.slice(0, 200), body: text };
}

export default async function handler(req, res) {
  const db = getSupabaseAdminClient();
  switch (req.method) {
    case "GET": {
      const session = await requireApiPermission(req, res, ["contacts.view", "messages.view"]);
      if (!session) return;
      const id = typeof req.query?.id === "string" ? req.query.id : "";
      if (!id) {
        const { data, error } = await repo.list();
        return error ? res.status(500).json({ error: error.message }) : res.json(data);
      }
      if (!UUID_RE.test(id)) return res.status(400).json({ error: "Invalid id." });
      const { data: message, error } = await db.from("contact_messages").select("*").eq("id", id).maybeSingle();
      if (error) return res.status(500).json({ error: error.message });
      if (!message) return res.status(404).json({ error: "Enquiry not found." });
      const { data: replies } = await db
        .from("contact_replies")
        .select("id, sender_name, sender_email, recipient, subject, body, email_status, created_at")
        .eq("message_id", id)
        .order("created_at", { ascending: true });
      return res.json({ message, replies: replies ?? [] });
    }
    case "POST": {
      if (isCrossSiteWrite(req)) return res.status(403).json({ error: "Cross-site request refused." });
      const session = await requireApiPermission(req, res, ["contacts.reply", "contacts.edit"]);
      if (!session) return;
      if (req.body?.compose === true) return compose(req, res, db, session);
      const { id } = req.body ?? {};
      if (typeof id !== "string" || !UUID_RE.test(id)) return res.status(400).json({ error: "id required" });
      const { data: message } = await db.from("contact_messages").select("*").eq("id", id).maybeSingle();
      if (!message) return res.status(404).json({ error: "Enquiry not found." });
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(message.email ?? "")) return res.status(400).json({ error: "This enquiry has no valid email address." });
      const reply = cleanReply(req.body ?? {}, message);
      if (reply.error) return res.status(400).json({ error: reply.error });

      const senderName = session.profile?.full_name || session.user.email;
      const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.okyerejayconsult.tech").replace(/\/+$/, "");
      const teamInbox = process.env.CONTACT_TO || "hello@okyerejayconsult.tech";
      const mail = await sendTemplatedEmail({
        // Conversations we started have no client message to quote.
        templateKey: isStaffStarted(message) ? "client_message" : "contact_reply",
        to: message.email,
        replyTo: teamInbox,
        reference: message.reference,
        signature: { name: senderName, title: session.profile?.job_title || "", email: teamInbox },
        metadata: { message_id: message.id, kind: "contact_reply" },
        variables: {
          user_name: message.name || "there",
          user_email: message.email,
          subject: reply.subject.replace(/^Re:\s*/i, "").replace(/\s*\[[^\]]+\]$/, ""),
          message_reference: message.reference || "",
          message_body: reply.body,
          original_message: String(message.message ?? "").slice(0, 1500),
          action_url: `${siteUrl}/book`,
        },
      });
      const status = mail?.status ?? "failed";
      const { data: saved, error: saveErr } = await db
        .from("contact_replies")
        .insert({
          message_id: message.id,
          sender_id: session.user.id,
          sender_name: senderName.slice(0, 120),
          sender_email: session.user.email,
          recipient: message.email,
          subject: mail?.subject?.slice(0, 200) || reply.subject,
          body: reply.body,
          email_status: status.slice(0, 20),
          email_log_id: mail?.logId ?? null,
        })
        .select("id, sender_name, sender_email, recipient, subject, body, email_status, created_at")
        .single();
      if (saveErr) return res.status(500).json({ error: `Email ${status}, but the reply could not be saved: ${saveErr.message}` });
      if (mail?.ok || status === "retrying") {
        await db.from("contact_messages").update({ status: "replied", reviewed_by: session.user.id }).eq("id", message.id);
      }
      await logAudit({ user: session.user, role: session.role, action: "reply", table: "contact_messages", recordId: message.id, summary: `${message.reference ?? ""} email ${status}` });
      if (!mail?.ok && status !== "retrying") {
        return res.status(502).json({ error: `The email was not sent (${mail?.error || status}). The draft is saved in the conversation.`, reply: saved });
      }
      return res.status(201).json({ ok: true, reply: saved, emailStatus: status });
    }
    case "PUT": {
      const session = await requireApiPermission(req, res, ["contacts.review", "contacts.edit"]);
      if (!session) return;
      const { id, status } = req.body ?? {};
      if (!id) return res.status(400).json({ error: "id required" });
      if (!MESSAGE_STATUSES.includes(status)) {
        return res.status(400).json({ error: "Invalid status" });
      }
      const { data, error } = await repo.update(id, { status, reviewed_by: session.user.id });
      if (error) return res.status(400).json({ error: error.message });
      await logAudit({ user: session.user, role: session.role, action: "update", table: "contact_messages", recordId: id, summary: `Status -> ${status}` });
      return res.json(data);
    }
    case "DELETE": {
      const session = await requireApiPermission(req, res, "contacts.delete");
      if (!session) return;
      const { id } = req.body ?? {};
      if (!id) return res.status(400).json({ error: "id required" });
      const { error } = await repo.delete(id);
      if (error) return res.status(400).json({ error: error.message });
      await logAudit({ user: session.user, role: session.role, action: "delete", table: "contact_messages", recordId: id });
      return res.status(204).end();
    }
    default:
      res.setHeader("Allow", "GET,POST,PUT,DELETE");
      return res.status(405).json({ error: "Method not allowed" });
  }
}

/** Starts a conversation with a client: new reference, company-template email, stored as an enquiry. */
async function compose(req, res, db, session) {
  if (!(await composeLimiter.consume(req, null, session.user.id))) return res.status(429).json({ error: "Too many new emails in the last hour. Please try again later." });
  const input = cleanCompose(req.body ?? {});
  if (input.error) return res.status(400).json({ error: input.error });
  const reference = generateReference("MSG");
  const { data: message, error } = await db
    .from("contact_messages")
    .insert({ name: input.name, email: input.email, subject: input.subject, message: STAFF_STARTED_NOTE, status: "replied", reference, reviewed_by: session.user.id })
    .select("*")
    .single();
  if (error) return res.status(500).json({ error: `Could not start the conversation: ${error.message}` });

  const senderName = session.profile?.full_name || session.user.email;
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.okyerejayconsult.tech").replace(/\/+$/, "");
  const teamInbox = process.env.CONTACT_TO || "hello@okyerejayconsult.tech";
  const mail = await sendTemplatedEmail({
    templateKey: "client_message",
    to: input.email,
    replyTo: teamInbox,
    reference,
    signature: { name: senderName, title: session.profile?.job_title || "", email: teamInbox },
    metadata: { message_id: message.id, kind: "client_message" },
    variables: { user_name: input.name.split(" ")[0] || input.name, user_email: input.email, subject: input.subject, message_reference: reference, message_body: input.body, action_url: `${siteUrl}/book` },
  });
  const status = mail?.status ?? "failed";
  await db.from("contact_replies").insert({
    message_id: message.id,
    sender_id: session.user.id,
    sender_name: senderName.slice(0, 120),
    sender_email: session.user.email,
    recipient: input.email,
    subject: (mail?.subject || input.subject).slice(0, 200),
    body: input.body,
    email_status: status.slice(0, 20),
    email_log_id: mail?.logId ?? null,
  });
  await logAudit({ user: session.user, role: session.role, action: "compose", table: "contact_messages", recordId: message.id, summary: `${reference} email ${status}` });
  if (!mail?.ok && status !== "retrying") return res.status(502).json({ error: `The email was not sent (${mail?.error || status}). The conversation is saved.`, id: message.id });
  return res.status(201).json({ ok: true, id: message.id, reference, emailStatus: status });
}
