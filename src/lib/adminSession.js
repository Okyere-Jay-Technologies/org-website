/**
 * Server-side admin sessions (see supabase/migrations/20261229_admin_sessions.sql).
 *
 * Signing in creates a random session id. The browser keeps it in an httpOnly cookie with no
 * expiry date, so it is dropped when the browser closes. The database keeps only its SHA-256 hash.
 * Every admin request checks it, so a session ends on the server when any of these happen:
 * - the user signs out, or signs out all sessions (here or from another device);
 * - 30 minutes pass without activity (IDLE_MS);
 * - 8 hours pass since sign-in, whatever the activity (ABSOLUTE_MS);
 * - the password changes, or the account is suspended or deleted.
 * Server-only: uses the service-role client. Web Crypto keeps it free of node: imports.
 */
import { clientIp } from "./clientIp.js";
import { sha256Hex } from "./rateLimit.js";
import { sessionCookieName } from "./adminSessionCookie.js";

export { sessionCookie, sessionCookieName } from "./adminSessionCookie.js";

export const IDLE_MS = 30 * 60_000;
export const ABSOLUTE_MS = 8 * 60 * 60_000;
// last_seen_at is written at most once a minute per session, not on every request.
const TOUCH_EVERY_MS = 60_000;

/** Adds a Set-Cookie header without dropping cookies other code already set on this response. */
export function appendSetCookie(res, cookie) {
  const existing = res.getHeader("Set-Cookie");
  const list = existing == null ? [] : Array.isArray(existing) ? existing : [String(existing)];
  const name = cookie.slice(0, cookie.indexOf("="));
  res.setHeader("Set-Cookie", [...list.filter((c) => !c.startsWith(`${name}=`)), cookie]);
}

export function readSessionToken(req, env = process.env) {
  const value = req?.cookies?.[sessionCookieName(env)];
  return typeof value === "string" && /^[a-f0-9]{64}$/.test(value) ? value : null;
}

function newToken() {
  const bytes = new Uint8Array(32);
  globalThis.crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

/** Creates a session for `userId`; returns the token for the cookie, or null if storing failed. */
export async function createAdminSession(db, { userId, req, now = Date.now() }) {
  if (!db || !userId) return null;
  const token = newToken();
  const ip = clientIp(req);
  const { error } = await db.from("admin_sessions").insert({
    token_hash: await sha256Hex(token),
    user_id: userId,
    created_at: new Date(now).toISOString(),
    last_seen_at: new Date(now).toISOString(),
    expires_at: new Date(now + ABSOLUTE_MS).toISOString(),
    ip_hash: ip ? await sha256Hex(`ip:${ip}`) : null,
    user_agent: String(req?.headers?.["user-agent"] ?? "").slice(0, 200) || null,
  });
  return error ? null : token;
}

/**
 * Pure check of a stored session row. Returns null when valid, otherwise why it is not:
 * missing | wrong_user | revoked | expired | idle.
 */
export function sessionProblem(row, userId, now = Date.now()) {
  if (!row) return "missing";
  if (row.user_id !== userId) return "wrong_user";
  if (row.revoked_at) return "revoked";
  if (Date.parse(row.expires_at) <= now) return "expired";
  if (Date.parse(row.last_seen_at) + IDLE_MS <= now) return "idle";
  return null;
}

/**
 * Validates the request's session for `userId`, ending it on the server if it has expired or gone
 * idle. `touch: "always"` records activity now (heartbeat). Returns { ok, id, reason, expiresAt }.
 */
export async function validateAdminSession(db, req, userId, { touch = "throttled", now = Date.now() } = {}) {
  const token = readSessionToken(req);
  if (!db || !token) return { ok: false, reason: "missing" };
  const { data: row, error } = await db
    .from("admin_sessions")
    .select("id, user_id, last_seen_at, expires_at, revoked_at")
    .eq("token_hash", await sha256Hex(token))
    .maybeSingle();
  if (error) return { ok: false, reason: "error" };

  const problem = sessionProblem(row, userId, now);
  if (problem) {
    if (problem === "expired" || problem === "idle") {
      await db.from("admin_sessions").update({ revoked_at: new Date(now).toISOString(), revoked_reason: problem }).eq("id", row.id).is("revoked_at", null);
    }
    return { ok: false, reason: problem };
  }

  if (touch === "always" || now - Date.parse(row.last_seen_at) >= TOUCH_EVERY_MS) {
    await db.from("admin_sessions").update({ last_seen_at: new Date(now).toISOString() }).eq("id", row.id);
  }
  return { ok: true, id: row.id, expiresAt: row.expires_at };
}

/** Ends the session behind this request's cookie (sign-out). */
export async function revokeRequestSession(db, req, reason = "sign_out") {
  const token = readSessionToken(req);
  if (!db || !token) return;
  await db
    .from("admin_sessions")
    .update({ revoked_at: new Date().toISOString(), revoked_reason: reason })
    .eq("token_hash", await sha256Hex(token))
    .is("revoked_at", null);
}

/** Ends every open session of a user, optionally keeping one (the one making the change). */
export async function revokeUserAdminSessions(db, userId, { exceptId = null, reason = "revoked" } = {}) {
  if (!db || !userId) return { ok: false };
  let query = db
    .from("admin_sessions")
    .update({ revoked_at: new Date().toISOString(), revoked_reason: reason })
    .eq("user_id", userId)
    .is("revoked_at", null);
  if (exceptId) query = query.neq("id", exceptId);
  const { error } = await query;
  return { ok: !error };
}

/** Open sessions of a user, newest first, for the profile page. */
export async function listUserAdminSessions(db, userId, now = Date.now()) {
  if (!db || !userId) return [];
  const { data } = await db
    .from("admin_sessions")
    .select("id, created_at, last_seen_at, expires_at, user_agent")
    .eq("user_id", userId)
    .is("revoked_at", null)
    .gt("expires_at", new Date(now).toISOString())
    .order("last_seen_at", { ascending: false })
    .limit(20);
  return (data ?? []).filter((row) => Date.parse(row.last_seen_at) + IDLE_MS > now);
}
