import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { clientIp } from "../src/lib/clientIp.js";
import { createMemoryStore, rateLimit, sha256Hex } from "../src/lib/rateLimit.js";
import { isCrossSiteWrite } from "../src/lib/requestOrigin.js";
import { authCookieOptions, timeoutFetch } from "../src/lib/timeoutFetch.js";

const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), "utf8");
const fakeRes = () => {
  const headers = {};
  return { headers, setHeader: (k, v) => { headers[k] = v; } };
};

test("clientIp prefers the headers Vercel sets over x-forwarded-for", () => {
  assert.equal(clientIp({ headers: { "x-vercel-forwarded-for": "203.0.113.1", "x-forwarded-for": "6.6.6.6" } }), "203.0.113.1");
  assert.equal(clientIp({ headers: { "x-real-ip": "203.0.113.2", "x-forwarded-for": "6.6.6.6" } }), "203.0.113.2");
  assert.equal(clientIp({ headers: { "x-forwarded-for": "203.0.113.3, 10.0.0.1" } }), "203.0.113.3");
  assert.equal(clientIp({ headers: {}, socket: { remoteAddress: "127.0.0.1" } }), "127.0.0.1");
  assert.equal(clientIp({ headers: { "x-real-ip": "x".repeat(200) } }).length, 64);
});

test("rate limiter allows max requests per window, then refuses with Retry-After", async () => {
  const limiter = rateLimit({ name: "t1", window: 60_000, max: 2, store: createMemoryStore() });
  const req = { headers: { "x-real-ip": "198.51.100.7" } };
  const r1 = fakeRes();
  assert.equal(await limiter.consume(req, r1), true);
  assert.equal(r1.headers["RateLimit-Remaining"], "1");
  assert.equal(await limiter.consume(req, fakeRes()), true);
  const r3 = fakeRes();
  assert.equal(await limiter.consume(req, r3), false);
  assert.ok(Number(r3.headers["Retry-After"]) >= 1);
  // A different client has its own budget.
  assert.equal(await limiter.consume({ headers: { "x-real-ip": "198.51.100.8" } }, fakeRes()), true);
});

test("rate limiter stores only hashed keys, never the raw IP or email", async () => {
  const seen = [];
  const store = { hit: async (key) => { seen.push(key); return { allowed: true, hits: 1, retryAfter: 1 }; } };
  const limiter = rateLimit({ name: "t2", store });
  await limiter.consume({ headers: { "x-real-ip": "198.51.100.9" } }, null);
  await limiter.consume({ headers: {} }, null, "person@example.com");
  assert.equal(seen.length, 2);
  for (const key of seen) {
    assert.match(key, /^t2:[0-9a-f]{64}$/);
    assert.ok(!key.includes("198.51") && !key.includes("example"));
  }
  assert.equal(seen[1], `t2:${await sha256Hex("t2|person@example.com")}`);
});

test("rate limiter falls back to memory when the database store fails", async () => {
  const store = { hit: async () => { throw new Error("function rate_limit_hit does not exist"); } };
  const limiter = rateLimit({ name: "t3", max: 1, store });
  const req = { headers: { "x-real-ip": "198.51.100.10" } };
  assert.equal(await limiter.consume(req, null), true);
  assert.equal(await limiter.consume(req, null), false, "memory fallback still limits");
});

test("memory store stays bounded under many distinct keys", async () => {
  const store = createMemoryStore();
  for (let i = 0; i < 6000; i += 1) await store.hit(`k${i}`, 60_000, 5);
  const r = await store.hit("k5999", 60_000, 5);
  assert.equal(r.allowed, true);
});

test("cross-site writes are refused; same-origin and non-browser requests pass", () => {
  const req = (method, headers) => ({ method, headers: { host: "www.okyerejayconsult.tech", ...headers } });
  assert.equal(isCrossSiteWrite(req("GET", { origin: "https://evil.example" })), false, "reads are not writes");
  assert.equal(isCrossSiteWrite(req("POST", { origin: "https://www.okyerejayconsult.tech" })), false);
  assert.equal(isCrossSiteWrite(req("POST", { origin: "https://evil.example" })), true);
  assert.equal(isCrossSiteWrite(req("DELETE", { origin: "null" })), true);
  assert.equal(isCrossSiteWrite(req("PUT", { "sec-fetch-site": "cross-site" })), true);
  assert.equal(isCrossSiteWrite(req("PUT", { "sec-fetch-site": "same-site", origin: "https://www.okyerejayconsult.tech" })), true);
  assert.equal(isCrossSiteWrite(req("POST", { "sec-fetch-site": "same-origin", origin: "https://www.okyerejayconsult.tech" })), false);
  assert.equal(isCrossSiteWrite(req("POST", {})), false, "server-to-server tools send neither header");
  assert.equal(isCrossSiteWrite(req("POST", { origin: "not a url" })), true);
});

test("timeoutFetch attaches an abort signal and times out", async () => {
  let seen;
  await timeoutFetch(1000, async (url, init) => { seen = init; return { ok: true }; })("https://x.test", { method: "POST" });
  assert.ok(seen.signal instanceof AbortSignal);
  assert.equal(seen.method, "POST");

  // AbortSignal.timeout's timer is unref'd; keep the event loop alive until it fires.
  const keepAlive = setTimeout(() => {}, 2000);
  const hang = (url, init) => new Promise((_, reject) => init.signal.addEventListener("abort", () => reject(init.signal.reason)));
  await assert.rejects(timeoutFetch(20, hang)("https://x.test"), (err) => err.name === "TimeoutError");
  clearTimeout(keepAlive);
});

test("auth cookies are Secure in production, SameSite=Lax and expire without refresh", () => {
  assert.equal(authCookieOptions({ NODE_ENV: "production" }).secure, true);
  assert.equal(authCookieOptions({ NODE_ENV: "development" }).secure, false);
  const opts = authCookieOptions({ NODE_ENV: "production" });
  assert.equal(opts.sameSite, "lax");
  assert.ok(opts.maxAge > 0 && opts.maxAge <= 24 * 60 * 60);
});

test("public form and auth APIs use the shared async limiter", () => {
  for (const file of ["src/pages/api/contact.js", "src/pages/api/apply.js", "src/pages/api/auth/confirm.js", "src/pages/api/auth/forgot-password.js"]) {
    const src = read(file);
    assert.ok(src.includes("await limiter.consume(req, res)"), `${file} awaits the limiter`);
    assert.ok(!src.includes("limiter.check("), `${file} still uses the old per-instance check`);
    assert.match(src, /rateLimit\(\{ name: "/, `${file} names its bucket`);
  }
  assert.ok(read("src/pages/api/auth/forgot-password.js").includes("emailLimiter.consume(req, null, email)"));
});

test("admin API guard refuses cross-site writes and limits writes per user", () => {
  const src = read("src/lib/supabase/auth.js");
  const guard = src.slice(src.indexOf("export async function requireApiPermission"));
  assert.ok(guard.indexOf("isCrossSiteWrite(req)") < guard.indexOf("getAdminSession(req, res)"), "origin check runs first");
  assert.ok(guard.includes("adminWriteLimiter.consume(req, res, session.user.id)"));
  assert.ok(guard.includes('"Cache-Control", "no-store"'));
});

test("every Supabase client has a timeout; auth clients use secure cookie options", () => {
  for (const file of ["src/lib/supabase/server.js", "src/lib/supabase/client.js", "src/middleware.js", "src/lib/content/supabase.js"]) {
    assert.ok(read(file).includes("timeoutFetch(TIMEOUTS."), `${file} sets a fetch timeout`);
  }
  for (const file of ["src/lib/supabase/server.js", "src/lib/supabase/client.js", "src/middleware.js"]) {
    assert.ok(read(file).includes("cookieOptions: authCookieOptions()"), `${file} sets cookie options`);
  }
});

test("rate limit migration: definer function locked to the service role, RLS on, buckets capped", () => {
  const sql = read("supabase/migrations/20261228_security_hardening.sql");
  assert.match(sql, /CREATE TABLE IF NOT EXISTS public\.rate_limits/);
  assert.match(sql, /ALTER TABLE public\.rate_limits ENABLE ROW LEVEL SECURITY/);
  assert.match(sql, /SECURITY DEFINER\s+SET search_path = ''/);
  assert.match(sql, /REVOKE ALL ON FUNCTION public\.rate_limit_hit\(TEXT, INTEGER, INTEGER\) FROM PUBLIC, anon, authenticated/);
  assert.match(sql, /WHERE id = 'media'/);
  assert.ok(!/image\/svg\+xml/.test(sql), "SVG is not an allowed upload type");
});

test("security headers: no powered-by, modern XSS header, COOP, tight permissions policy", () => {
  const cfg = read("next.config.js");
  assert.ok(cfg.includes("poweredByHeader: false"));
  assert.ok(cfg.includes('{ key: "X-XSS-Protection", value: "0" }'));
  assert.ok(cfg.includes('"Cross-Origin-Opener-Policy", value: "same-origin"'));
  assert.ok(cfg.includes("payment=()"));
  // Unsupported features make browsers log "Unrecognized feature" on every page.
  assert.ok(!cfg.includes("browsing-topics"), "browsing-topics is not recognized by all browsers");
  assert.ok(cfg.includes("frame-ancestors 'none'"));
});

test("SMTP requires verified TLS 1.2+; API functions have a max duration", () => {
  const mail = read("src/lib/email/service.js");
  assert.ok(mail.includes('tls: { minVersion: "TLSv1.2", rejectUnauthorized: true }'));
  const vercel = JSON.parse(read("vercel.json"));
  assert.ok(vercel.functions["src/pages/api/**/*.js"].maxDuration <= 60);
  assert.equal(vercel.crons.length, 2);
});

test("admin shell has a theme toggle and idle sign-out; forms time out", () => {
  const layout = read("src/components/admin/AdminLayout.jsx");
  assert.ok(layout.includes("<ThemeToggle />"), "top bar toggle");
  assert.ok(layout.includes('<ThemeToggle className="ojt-admin-sidebar__theme" />'), "sidebar toggle");
  assert.ok(layout.includes('useIdleSignOut({ onTimeout: () => signOut("idle") })'));
  assert.ok(read("src/pages/admin/login.jsx").includes('router.query?.reason === "idle"'));
  for (const f of ["src/components/ui/ContactForm.jsx", "src/components/ui/ApplyForm.jsx"]) {
    assert.ok(read(f).includes("AbortSignal.timeout(60_000)"), `${f} times out`);
  }
});
