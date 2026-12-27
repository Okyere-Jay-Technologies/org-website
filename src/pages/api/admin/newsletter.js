/**
 * Admin newsletter & alerts.
 * GET  (newsletter.view): counts, latest subscribers and campaigns. ?export=csv downloads active subscribers.
 * POST (newsletter.send):
 *   { action: "test", subject, body, topic, actionLabel, actionUrl } sends one copy to yourself.
 *   { action: "send", ...campaign } starts a campaign and sends the first batch;
 *   { action: "send", campaignId } sends the next batch. The page repeats until done, so each
 *   request stays well inside the serverless time limit. Every email carries a one-click
 *   unsubscribe link and List-Unsubscribe headers; idempotency keys stop double sends.
 * DELETE { id } (newsletter.delete): remove a subscriber permanently (right to erasure).
 */
import { requireApiPermission } from "@/lib/supabase/auth";
import { getSupabaseAdminClient } from "@/lib/supabase/server";
import { logAudit } from "@/lib/supabase/cms";
import { sendTemplatedEmail } from "@/lib/email/service";
import { isCrossSiteWrite } from "@/lib/requestOrigin";
import { cleanCampaign } from "@/lib/newsletterShared";
import { oneClickUrl, unsubscribeUrl } from "@/lib/newsletter";

const BATCH = 20;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Spreadsheet-safe CSV cell: quoted, and formulas (=, +, -, @) neutralised. */
export function csvCell(value) {
  let text = String(value ?? "");
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

function audience(db, topic) {
  let q = db.from("newsletter_subscribers").select("id, email, name", { count: "exact" }).eq("status", "active");
  if (topic !== "all") q = q.contains("topics", [topic]);
  return q;
}

async function sendOne(sub, campaign, { idempotencyKey = null, test = false } = {}) {
  return sendTemplatedEmail({
    templateKey: "newsletter",
    to: sub.email,
    idempotencyKey,
    metadata: { kind: test ? "newsletter_test" : "newsletter", campaign_id: campaign.id ?? null },
    headers: test
      ? undefined
      : {
          "List-Unsubscribe": `<${oneClickUrl(sub.id)}>, <mailto:${process.env.CONTACT_TO || "hello@okyerejayconsult.tech"}?subject=unsubscribe>`,
          "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
        },
    variables: {
      user_name: sub.name?.split(" ")[0] || "there",
      user_email: sub.email,
      subject: campaign.subject,
      message_body: campaign.body,
      action_label: campaign.action_label || campaign.actionLabel || "",
      action_url: campaign.action_url || campaign.actionUrl || "",
      unsubscribe_url: test ? `${(process.env.NEXT_PUBLIC_SITE_URL || "https://www.okyerejayconsult.tech").replace(/\/+$/, "")}/newsletter` : unsubscribeUrl(sub.id),
    },
  });
}

export default async function handler(req, res) {
  const db = getSupabaseAdminClient();

  if (req.method === "GET") {
    const session = await requireApiPermission(req, res, "newsletter.view");
    if (!session) return;
    if (!db) return res.status(503).json({ error: "Database not configured." });
    res.setHeader("Cache-Control", "no-store");
    if (req.query.export === "csv") {
      const { data, error } = await db.from("newsletter_subscribers").select("email, name, topics, confirmed_at, source").eq("status", "active").order("confirmed_at", { ascending: true }).limit(50_000);
      if (error) return res.status(500).json({ error: error.message });
      const rows = [["email", "name", "topics", "confirmed_at", "source"], ...(data ?? []).map((r) => [r.email, r.name, (r.topics ?? []).join(" "), r.confirmed_at, r.source])];
      await logAudit({ user: session.user, role: session.role, action: "export", table: "newsletter_subscribers", summary: `${rows.length - 1} active subscribers` });
      res.setHeader("Content-Type", "text/csv; charset=utf-8");
      res.setHeader("Content-Disposition", `attachment; filename="newsletter-subscribers-${new Date().toISOString().slice(0, 10)}.csv"`);
      return res.send(rows.map((r) => r.map(csvCell).join(",")).join("\r\n"));
    }
    const [{ data: subs, error }, { data: campaigns }] = await Promise.all([
      db.from("newsletter_subscribers").select("id, email, name, topics, status, source, created_at, confirmed_at, unsubscribed_at").order("created_at", { ascending: false }).limit(1000),
      db.from("newsletter_campaigns").select("id, subject, topic, status, sent_count, failed_count, sent_by_name, created_at, finished_at").order("created_at", { ascending: false }).limit(20),
    ]);
    if (error) return res.status(500).json({ error: error.message });
    const list = subs ?? [];
    const active = list.filter((s) => s.status === "active");
    const counts = {
      active: active.length,
      pending: list.filter((s) => s.status === "pending").length,
      unsubscribed: list.filter((s) => s.status === "unsubscribed").length,
      topics: Object.fromEntries(["jobs", "news", "insights"].map((t) => [t, active.filter((s) => (s.topics ?? []).includes(t)).length])),
    };
    return res.json({ counts, subscribers: list, campaigns: campaigns ?? [] });
  }

  if (req.method === "DELETE") {
    if (isCrossSiteWrite(req)) return res.status(403).json({ error: "Cross-site request refused." });
    const session = await requireApiPermission(req, res, "newsletter.delete");
    if (!session) return;
    const id = req.body?.id;
    if (typeof id !== "string" || !UUID_RE.test(id)) return res.status(400).json({ error: "id required" });
    const { error } = await db.from("newsletter_subscribers").delete().eq("id", id);
    if (error) return res.status(400).json({ error: error.message });
    await logAudit({ user: session.user, role: session.role, action: "delete", table: "newsletter_subscribers", recordId: id });
    return res.json({ ok: true });
  }

  if (req.method !== "POST") {
    res.setHeader("Allow", "GET,POST,DELETE");
    return res.status(405).json({ error: "Method not allowed" });
  }
  if (isCrossSiteWrite(req)) return res.status(403).json({ error: "Cross-site request refused." });
  const session = await requireApiPermission(req, res, "newsletter.send");
  if (!session) return;
  if (!db) return res.status(503).json({ error: "Database not configured." });
  const body = req.body ?? {};

  if (body.action === "test") {
    const campaign = cleanCampaign(body);
    if (campaign.error) return res.status(400).json({ error: campaign.error });
    const mail = await sendOne({ id: null, email: session.user.email, name: session.profile?.full_name }, campaign, { test: true });
    if (!mail?.ok) return res.status(502).json({ error: `Test not sent (${mail?.error || mail?.status}).` });
    return res.json({ ok: true, to: session.user.email });
  }

  if (body.action !== "send") return res.status(400).json({ error: "Unknown action." });

  let campaign;
  if (body.campaignId) {
    if (!UUID_RE.test(String(body.campaignId))) return res.status(400).json({ error: "Invalid campaign." });
    const { data } = await db.from("newsletter_campaigns").select("*").eq("id", body.campaignId).maybeSingle();
    if (!data) return res.status(404).json({ error: "Campaign not found." });
    if (data.status !== "sending") return res.json({ campaignId: data.id, done: true, sent: data.sent_count, failed: data.failed_count });
    campaign = data;
  } else {
    const clean = cleanCampaign(body);
    if (clean.error) return res.status(400).json({ error: clean.error });
    const { data, error } = await db
      .from("newsletter_campaigns")
      .insert({
        subject: clean.subject,
        body: clean.body,
        topic: clean.topic,
        action_label: clean.actionLabel || null,
        action_url: clean.actionUrl || null,
        sent_by: session.user.id,
        sent_by_name: (session.profile?.full_name || session.user.email).slice(0, 120),
      })
      .select("*")
      .single();
    if (error) return res.status(500).json({ error: error.message });
    campaign = data;
    await logAudit({ user: session.user, role: session.role, action: "newsletter_send", table: "newsletter_campaigns", recordId: data.id, summary: `${clean.topic}: ${clean.subject}`.slice(0, 200) });
  }

  const { count: total } = await audience(db, campaign.topic).limit(1);
  let q = audience(db, campaign.topic).order("id", { ascending: true }).limit(BATCH);
  if (campaign.last_subscriber_id) q = q.gt("id", campaign.last_subscriber_id);
  const { data: batch, error: batchErr } = await q;
  if (batchErr) return res.status(500).json({ error: batchErr.message });

  let sent = 0;
  let failed = 0;
  for (const sub of batch ?? []) {
    const mail = await sendOne(sub, campaign, { idempotencyKey: `nl:${campaign.id}:${sub.id}` });
    if (mail?.ok || mail?.status === "retrying") sent += 1;
    else failed += 1;
  }
  const done = (batch ?? []).length < BATCH;
  const now = new Date().toISOString();
  const update = {
    sent_count: campaign.sent_count + sent,
    failed_count: campaign.failed_count + failed,
    last_subscriber_id: batch?.length ? batch[batch.length - 1].id : campaign.last_subscriber_id,
    ...(done ? { status: "sent", finished_at: now } : {}),
  };
  await db.from("newsletter_campaigns").update(update).eq("id", campaign.id);
  if (batch?.length) await db.from("newsletter_subscribers").update({ last_sent_at: now }).in("id", batch.map((s) => s.id));
  return res.json({ campaignId: campaign.id, done, total: total ?? 0, sent: update.sent_count, failed: update.failed_count });
}
