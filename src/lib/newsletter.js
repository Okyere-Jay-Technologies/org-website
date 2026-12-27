/**
 * Server-only newsletter helpers: signed confirm / unsubscribe links and hashed IPs.
 * Links carry the subscriber id and an HMAC (AUTH_LINK_SECRET, else the service role key), so the
 * database stores no tokens. Confirm links expire after 7 days; unsubscribe links never expire.
 */
import { createHmac, timingSafeEqual } from "node:crypto";

export const CONFIRM_LIFETIME_MS = 7 * 86_400_000;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function key(env = process.env) {
  return env.AUTH_LINK_SECRET || env.SUPABASE_SERVICE_ROLE_KEY || "";
}

export function signNewsletter(action, id, exp = "", env = process.env) {
  return createHmac("sha256", key(env)).update(`newsletter:${action}:${id}:${exp}`).digest("base64url");
}

function siteUrl(env = process.env) {
  return (env.NEXT_PUBLIC_SITE_URL || "https://www.okyerejayconsult.tech").replace(/\/+$/, "");
}

export function confirmUrl(id, now = Date.now(), env = process.env) {
  const exp = String(now + CONFIRM_LIFETIME_MS);
  return `${siteUrl(env)}/newsletter?${new URLSearchParams({ action: "confirm", id, exp, sig: signNewsletter("confirm", id, exp, env) })}`;
}

export function unsubscribeUrl(id, env = process.env) {
  return `${siteUrl(env)}/newsletter?${new URLSearchParams({ action: "unsubscribe", id, sig: signNewsletter("unsubscribe", id, "", env) })}`;
}

/** One-click unsubscribe endpoint for the List-Unsubscribe header (RFC 8058). */
export function oneClickUrl(id, env = process.env) {
  return `${siteUrl(env)}/api/newsletter/manage?${new URLSearchParams({ action: "unsubscribe", id, sig: signNewsletter("unsubscribe", id, "", env) })}`;
}

/** Returns null when the link is valid, otherwise "invalid" or "expired". */
export function newsletterLinkProblem({ action, id, exp, sig }, now = Date.now(), env = process.env) {
  if (!["confirm", "unsubscribe"].includes(action) || !UUID_RE.test(String(id ?? "")) || typeof sig !== "string" || !key(env)) return "invalid";
  const expected = Buffer.from(signNewsletter(action, id, action === "confirm" ? String(exp ?? "") : "", env));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return "invalid";
  if (action === "confirm" && !(Number(exp) > now)) return "expired";
  return null;
}

export function hashIp(ip, env = process.env) {
  if (!ip) return null;
  return createHmac("sha256", key(env)).update(`ip:${ip}`).digest("hex");
}
