/**
 * POST /api/newsletter/subscribe { email, name?, topics[], consent: true }
 * Double opt-in: stores the address as "pending" and emails a signed confirmation link (7 days).
 * The answer is the same whether or not the address is already subscribed, so the form cannot be
 * used to find out who is on the list. Rate limited per IP and per address; honeypot field "company".
 */
import { guardPost } from "@/lib/apiGuard";
import { isCrossSiteWrite } from "@/lib/requestOrigin";
import { rateLimit } from "@/lib/rateLimit";
import { clientIp } from "@/lib/clientIp";
import { getSupabaseAdminClient } from "@/lib/supabase/server";
import { sendTemplatedEmail } from "@/lib/email/service";
import { CONSENT_TEXT, NEWSLETTER_TOPICS, cleanSubscribe } from "@/lib/newsletterShared";
import { confirmUrl, hashIp } from "@/lib/newsletter";

const ipLimiter = rateLimit({ name: "newsletter-ip", window: 60 * 60_000, max: 8 });
const emailLimiter = rateLimit({ name: "newsletter-email", window: 24 * 60 * 60_000, max: 3 });
const RESEND_AFTER_MS = 10 * 60_000;
const DONE = { ok: true, message: "Almost there: check your inbox and click the link to confirm your subscription." };

export default async function handler(req, res) {
  if (!guardPost(req, res, { maxBytes: 4 * 1024 })) return;
  if (isCrossSiteWrite(req)) return res.status(403).json({ error: "Cross-site request refused." });
  const started = Date.now();
  const finish = async (status, body) => {
    // Uniform minimum time so a known address cannot be told apart by speed.
    const wait = 700 - (Date.now() - started);
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    return res.status(status).json(body);
  };
  if (req.body?.company) return finish(200, DONE); // honeypot: bots fill every field
  if (!(await ipLimiter.consume(req, res))) return res.status(429).json({ error: "Too many sign-ups from your network. Please try again later." });
  const input = cleanSubscribe(req.body ?? {});
  if (input.error) return res.status(400).json({ error: input.error });
  if (!(await emailLimiter.consume(req, null, input.email))) return finish(200, DONE);

  const db = getSupabaseAdminClient();
  if (!db) return res.status(503).json({ error: "Sign-up is not available right now. Please try again later." });

  const { data: existing } = await db.from("newsletter_subscribers").select("id, status, confirm_sent_at").eq("email", input.email).maybeSingle(); // stored lower-case
  let row = existing;
  const now = new Date();
  if (existing?.status === "active") {
    await db.from("newsletter_subscribers").update({ topics: input.topics, ...(input.name ? { name: input.name } : {}) }).eq("id", existing.id);
    return finish(200, DONE);
  }
  if (existing && existing.status === "pending" && existing.confirm_sent_at && now - new Date(existing.confirm_sent_at) < RESEND_AFTER_MS) {
    return finish(200, DONE);
  }
  const fields = {
    topics: input.topics,
    name: input.name || null,
    status: "pending",
    source: String(req.body?.source ?? "website").replace(/[^a-z-]/gi, "").slice(0, 40) || "website",
    consent_text: CONSENT_TEXT,
    ip_hash: hashIp(clientIp(req)),
    confirm_sent_at: now.toISOString(),
  };
  if (existing) {
    await db.from("newsletter_subscribers").update(fields).eq("id", existing.id);
  } else {
    const { data, error } = await db.from("newsletter_subscribers").insert({ email: input.email, ...fields }).select("id").single();
    if (error) {
      // A parallel sign-up for the same address: treat it like an existing one.
      if (error.code === "23505") return finish(200, DONE);
      console.error("[newsletter] insert failed:", error.message);
      return res.status(500).json({ error: "We could not save your sign-up. Please try again." });
    }
    row = data;
  }

  const topicLabels = NEWSLETTER_TOPICS.filter((t) => input.topics.includes(t.key)).map((t) => t.label.toLowerCase());
  await sendTemplatedEmail({
    templateKey: "newsletter_confirm",
    to: input.email,
    variables: { user_name: input.name?.split(" ")[0] || "there", user_email: input.email, subject: topicLabels.join(", "), action_url: confirmUrl(row.id) },
    redactVariables: ["action_url"],
    metadata: { kind: "newsletter_confirm", subscriber_id: row.id },
  });
  return finish(200, DONE);
}
