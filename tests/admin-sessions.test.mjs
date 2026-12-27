import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { authCookieOptions, browserSessionCookie } from "../src/lib/timeoutFetch.js";
import { sessionCookie, sessionCookieName } from "../src/lib/adminSessionCookie.js";
import { ABSOLUTE_MS, IDLE_MS, readSessionToken, sessionProblem, validateAdminSession } from "../src/lib/adminSession.js";
import { adminRedirectPath } from "../src/lib/safe-helpers.js";

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const TOKEN = "a".repeat(64);

test("session cookie: httpOnly, Lax, Secure + __Host- in production, no expiry; clearing sets Max-Age=0", () => {
  const prod = sessionCookie(TOKEN, { env: { NODE_ENV: "production" } });
  assert.equal(prod, `__Host-ojt_sid=${TOKEN}; Path=/; HttpOnly; SameSite=Lax; Secure`);
  assert.ok(!/Max-Age|Expires/i.test(prod), "ends with the browser");
  assert.equal(sessionCookieName({ NODE_ENV: "development" }), "ojt_sid");
  assert.match(sessionCookie("", { clear: true, env: { NODE_ENV: "production" } }), /^__Host-ojt_sid=; .*Max-Age=0$/);
});

test("Supabase cookies lose the library's 400-day Max-Age but keep deletions", () => {
  const env = { NODE_ENV: "production" };
  const set = browserSessionCookie({ path: "/", sameSite: "lax", maxAge: 400 * 86400, expires: new Date() }, env);
  assert.equal(set.maxAge, undefined);
  assert.equal(set.expires, undefined);
  assert.equal(set.httpOnly, true);
  assert.equal(set.secure, true);
  assert.equal(browserSessionCookie({ maxAge: 0 }, env).maxAge, 0, "removal still works");
  assert.equal(authCookieOptions(env).httpOnly, true);
});

test("session rules: owner, revoked, absolute expiry and 30-minute idle", () => {
  const now = Date.parse("2026-12-27T12:00:00Z");
  const row = { user_id: "u1", revoked_at: null, expires_at: new Date(now + 1000).toISOString(), last_seen_at: new Date(now - 60_000).toISOString() };
  assert.equal(sessionProblem(row, "u1", now), null);
  assert.equal(sessionProblem(null, "u1", now), "missing");
  assert.equal(sessionProblem(row, "u2", now), "wrong_user");
  assert.equal(sessionProblem({ ...row, revoked_at: new Date(now).toISOString() }, "u1", now), "revoked");
  assert.equal(sessionProblem({ ...row, expires_at: new Date(now).toISOString() }, "u1", now), "expired");
  assert.equal(sessionProblem({ ...row, last_seen_at: new Date(now - IDLE_MS).toISOString() }, "u1", now), "idle");
  assert.equal(IDLE_MS, 30 * 60_000);
  assert.equal(ABSOLUTE_MS, 8 * 60 * 60_000);
});

test("only a 64-hex session id is read from the cookie", () => {
  const name = sessionCookieName();
  assert.equal(readSessionToken({ cookies: { [name]: TOKEN } }), TOKEN);
  assert.equal(readSessionToken({ cookies: { [name]: "abc" } }), null);
  assert.equal(readSessionToken({ cookies: { [name]: `${TOKEN}'; drop` } }), null);
  assert.equal(readSessionToken({}), null);
});

/** Minimal stand-in for the Supabase query builder used by validateAdminSession. */
function fakeDb(row) {
  const calls = [];
  const builder = (op) => {
    const q = {
      _op: op,
      select() { return q; },
      update(patch) { q._op = "update"; q._patch = patch; return q; },
      eq() { return q; },
      is() { return q; },
      maybeSingle: async () => ({ data: row, error: null }),
      then(resolve) { calls.push({ op: q._op, patch: q._patch }); resolve({ error: null }); },
    };
    return q;
  };
  return { calls, from: () => builder("select") };
}

test("validateAdminSession ends idle sessions on the server and refreshes active ones", async () => {
  const now = Date.parse("2026-12-27T12:00:00Z");
  const req = { cookies: { [sessionCookieName()]: TOKEN } };
  const base = { id: "s1", user_id: "u1", revoked_at: null, expires_at: new Date(now + ABSOLUTE_MS).toISOString() };

  const idle = fakeDb({ ...base, last_seen_at: new Date(now - IDLE_MS - 1).toISOString() });
  assert.deepEqual(await validateAdminSession(idle, req, "u1", { now }), { ok: false, reason: "idle" });
  assert.equal(idle.calls[0].patch.revoked_reason, "idle");

  const active = fakeDb({ ...base, last_seen_at: new Date(now - 5 * 60_000).toISOString() });
  const ok = await validateAdminSession(active, req, "u1", { now });
  assert.equal(ok.ok, true);
  assert.ok(active.calls[0].patch.last_seen_at, "activity recorded");

  const fresh = fakeDb({ ...base, last_seen_at: new Date(now - 5_000).toISOString() });
  await validateAdminSession(fresh, req, "u1", { now });
  assert.equal(fresh.calls.length, 0, "throttled: no write within a minute");

  assert.equal((await validateAdminSession(fakeDb(null), { cookies: {} }, "u1", { now })).reason, "missing");
});

test("after sign-in only /admin paths are allowed as the destination", () => {
  assert.equal(adminRedirectPath("/admin/posts"), "/admin/posts");
  assert.equal(adminRedirectPath("/admin?denied=1"), "/admin?denied=1");
  for (const bad of ["//evil.example", "https://evil.example", "/login", "/administrator", "\\\\evil", undefined, 42]) {
    assert.equal(adminRedirectPath(bad), "/admin", String(bad));
  }
});

test("access needs active staff and a server session; failures refuse access", () => {
  const auth = read("src/lib/supabase/auth.js");
  assert.ok(!auth.includes("DEFAULT_ROLE_MAP.viewer"), "no viewer fallback for unknown accounts");
  assert.ok(auth.includes('if (!profile) return NO_ACCESS("no_profile")'));
  assert.ok(auth.includes('if (!ignoreStatus && profile.status !== "active")'));
  assert.ok(auth.includes('return NO_ACCESS("unavailable");'), "fails closed on errors");
  const session = auth.slice(auth.indexOf("export async function getAdminSession"));
  assert.ok(session.indexOf('access.status !== "active"') < session.indexOf("validateAdminSession("));
  assert.ok(auth.includes("/login?next="));
});

test("login API: same-site, rate limited per IP and email, staff only, generic errors", () => {
  const src = read("src/pages/api/auth/login.js");
  assert.ok(src.includes("isCrossSiteWrite(req)"));
  assert.match(src, /name: "login-ip", window: 15 \* 60_000, max: 10/);
  assert.match(src, /name: "login-email", window: 15 \* 60_000, max: 5/);
  assert.ok(src.includes('"Incorrect email or password."'));
  const refused = src.slice(src.indexOf('access.status !== "active"'));
  assert.ok(refused.indexOf("signOut(") < refused.indexOf("createAdminSession("), "non-staff are signed back out");
  assert.ok(src.includes("appendSetCookie(res, sessionCookie(token))"));
});

test("logout ends the server session and clears cookies; sign-out reaches every tab", () => {
  const out = read("src/pages/api/auth/logout.js");
  assert.ok(out.includes("revokeRequestSession(") && out.includes('sessionCookie("", { clear: true })') && out.includes("signOut("));
  const layout = read("src/components/admin/AdminLayout.jsx");
  assert.ok(layout.includes('fetch("/api/auth/logout"') && layout.includes("broadcastSignOut()"));
  const idle = read("src/lib/useIdleSignOut.js");
  assert.ok(idle.includes('fetch("/api/auth/session"') && idle.includes('finish("expired")') && idle.includes("SIGNED_OUT_KEY"));
});

test("sessions end on password change, sign out everywhere and suspension", () => {
  const profile = read("src/pages/api/admin/profile.js");
  assert.ok(profile.includes('exceptId: session.sessionId, reason: "password_change"'));
  assert.ok(profile.includes('revokeUserAdminSessions(supabase, session.user.id, { reason: "sign_out_all" })'));
  assert.ok(read("src/pages/api/admin/staff.js").includes("revokeUserAdminSessions(supabase, id, { reason: `account_${profPatch.status}` })"));
  assert.ok(read("src/pages/api/auth/confirm.js").includes("createAdminSession(admin"));
});

test("sign-in lives at /login; the browser never holds a Supabase client", () => {
  assert.ok(existsSync(new URL("../src/pages/login.jsx", import.meta.url)));
  assert.ok(!existsSync(new URL("../src/pages/admin/login.jsx", import.meta.url)));
  assert.ok(!existsSync(new URL("../src/lib/supabase/client.js", import.meta.url)));
  assert.ok(read("src/pages/login.jsx").includes('fetch("/api/auth/login"'));
  assert.ok(read("next.config.js").includes('{ source: "/admin/login", destination: "/login", permanent: true }'));
  const mw = read("src/middleware.js");
  assert.ok(mw.includes('"/login"') && mw.includes("sessionCookieName()") && mw.includes("browserSessionCookie(options)"));
  assert.ok(!mw.includes("@/lib/adminSession\""), "middleware stays edge-safe");
});

test("admin_sessions migration: hashed ids, RLS, service role only; old rows cleaned up", () => {
  const sql = read("supabase/migrations/20261229_admin_sessions.sql");
  assert.match(sql, /token_hash text not null unique check \(char_length\(token_hash\) = 64\)/);
  assert.match(sql, /references auth\.users \(id\) on delete cascade/);
  assert.match(sql, /enable row level security/);
  assert.match(sql, /revoke all on public\.admin_sessions from anon, authenticated/);
  assert.ok(read("src/pages/api/cron/retention.js").includes('.from("admin_sessions")'));
});
