/**
 * POST /api/newsletter/manage: confirm or unsubscribe with a signed link.
 * - From the /newsletter page: JSON { action, id, exp?, sig }.
 * - One-click unsubscribe from mail apps (RFC 8058): POST with the parameters in the address and
 *   the body "List-Unsubscribe=One-Click".
 * POST-only, so link scanners that open GET links cannot confirm or unsubscribe anyone.
 */
import { getSupabaseAdminClient } from "@/lib/supabase/server";
import { newsletterLinkProblem } from "@/lib/newsletter";
import { rateLimit } from "@/lib/rateLimit";

const limiter = rateLimit({ name: "newsletter-manage", window: 60_000, max: 20 });

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed." });
  }
  if (!(await limiter.consume(req, res))) return res.status(429).json({ error: "Too many requests. Please try again in a minute." });
  const body = req.body && typeof req.body === "object" ? req.body : {};
  const pick = (k) => (typeof body[k] === "string" ? body[k] : typeof req.query[k] === "string" ? req.query[k] : "");
  const link = { action: pick("action"), id: pick("id"), exp: pick("exp"), sig: pick("sig") };
  const problem = newsletterLinkProblem(link);
  if (problem === "expired") return res.status(410).json({ error: "This confirmation link has expired. Please sign up again on our website." });
  if (problem) return res.status(400).json({ error: "This link is not valid. Please use the latest email we sent you." });

  const db = getSupabaseAdminClient();
  if (!db) return res.status(503).json({ error: "Please try again later." });
  const { data: sub } = await db.from("newsletter_subscribers").select("id, status").eq("id", link.id).maybeSingle();
  if (!sub) return res.status(404).json({ error: "We could not find this subscription. It may have been removed." });

  const now = new Date().toISOString();
  if (link.action === "confirm") {
    if (sub.status !== "active") await db.from("newsletter_subscribers").update({ status: "active", confirmed_at: now, unsubscribed_at: null }).eq("id", sub.id);
    return res.json({ ok: true, status: "active", message: "You're subscribed. Thank you! We'll only email you about the topics you chose." });
  }
  if (sub.status !== "unsubscribed") await db.from("newsletter_subscribers").update({ status: "unsubscribed", unsubscribed_at: now }).eq("id", sub.id);
  return res.json({ ok: true, status: "unsubscribed", message: "You've been unsubscribed and won't receive any more emails from us." });
}
