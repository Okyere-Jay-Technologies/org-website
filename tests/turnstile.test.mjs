import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { expectedHostnames, verifyTurnstile } from "../src/lib/turnstile.js";

const ENV = { TURNSTILE_SECRET_KEY: "test-secret", NEXT_PUBLIC_SITE_URL: "https://okyerejayconsult.tech", NODE_ENV: "production" };
const reply = (data, ok = true) => async () => ({ ok, json: async () => data });

test("accepts only a successful token with the right action and an allowed hostname", async () => {
  const good = { success: true, action: "contact", hostname: "okyerejayconsult.tech" };
  assert.equal((await verifyTurnstile("tok", { action: "contact", env: ENV, fetchImpl: reply(good) })).ok, true);
  assert.equal((await verifyTurnstile("tok", { action: "apply", env: ENV, fetchImpl: reply(good) })).ok, false, "wrong action");
  assert.equal((await verifyTurnstile("tok", { action: "contact", env: ENV, fetchImpl: reply({ ...good, hostname: "evil.example" }) })).ok, false, "wrong host");
  assert.equal((await verifyTurnstile("tok", { action: "contact", env: ENV, fetchImpl: reply({ ...good, success: false, "error-codes": ["timeout-or-duplicate"] }) })).ok, false, "replay");
  assert.equal((await verifyTurnstile("tok", { action: "contact", env: ENV, fetchImpl: reply(good, false) })).ok, false, "HTTP error");
  assert.equal((await verifyTurnstile("tok", { action: "contact", env: ENV, fetchImpl: async () => { throw new Error("timeout"); } })).ok, false, "network error");
});

test("rejects missing, non-string and oversized tokens before calling siteverify", async () => {
  let called = false;
  const spy = async () => { called = true; return { ok: true, json: async () => ({ success: true }) }; };
  for (const t of [undefined, "", 42, "x".repeat(2049)]) assert.equal((await verifyTurnstile(t, { env: ENV, fetchImpl: spy })).ok, false);
  assert.equal(called, false);
});

test("sends secret, response and remoteip as a form body with a timeout", async () => {
  let seen;
  await verifyTurnstile("tok", { action: "contact", remoteip: "203.0.113.9", env: ENV, fetchImpl: async (url, init) => { seen = { url, init }; return { ok: true, json: async () => ({ success: false }) }; } });
  assert.equal(seen.url, "https://challenges.cloudflare.com/turnstile/v0/siteverify");
  assert.equal(seen.init.headers["Content-Type"], "application/x-www-form-urlencoded");
  assert.equal(seen.init.body.get("response"), "tok");
  assert.equal(seen.init.body.get("remoteip"), "203.0.113.9");
  assert.ok(seen.init.signal, "request must have an abort signal");
});

test("missing secret: skipped in development, fails closed in production when the widget is live", async () => {
  assert.equal((await verifyTurnstile("", { env: { NODE_ENV: "development" } })).ok, true);
  const r = await verifyTurnstile("tok", { env: { NODE_ENV: "production", NEXT_PUBLIC_TURNSTILE_SITE_KEY: "site" } });
  assert.equal(r.ok, false);
});

test("hostname allowlist: localhost only outside production", () => {
  assert.deepEqual([...expectedHostnames({ NODE_ENV: "production", TURNSTILE_HOSTNAMES: "a.com, localhost ,www.a.com" })], ["a.com", "www.a.com"]);
  assert.ok(expectedHostnames({ NODE_ENV: "development", NEXT_PUBLIC_SITE_URL: "https://a.com" }).has("localhost"));
  assert.ok(expectedHostnames({ NODE_ENV: "production", NEXT_PUBLIC_SITE_URL: "https://a.com" }).has("a.com"));
});

test("forms send the token with a per-form action and reset the single-use widget", () => {
  for (const [file, action] of [["src/components/ui/ContactForm.jsx", "contact"], ["src/components/ui/ApplyForm.jsx", "apply"]]) {
    const src = readFileSync(new URL(`../${file}`, import.meta.url), "utf8");
    assert.match(src, new RegExp(`<Turnstile[^>]*action="${action}"`));
    assert.match(src, /"cf-turnstile-response": token/);
    assert.match(src, /finally \{\s*turnstile\.current\?\.reset\(\);/);
  }
  for (const [file, action] of [["src/pages/api/contact.js", "contact"], ["src/pages/api/apply.js", "apply"]]) {
    assert.match(readFileSync(new URL(`../${file}`, import.meta.url), "utf8"), new RegExp(`action: "${action}"`));
  }
});
