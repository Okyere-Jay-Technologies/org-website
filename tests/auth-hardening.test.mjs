import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const ROOT = new URL("..", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
const read = (rel) => readFileSync(join(ROOT, rel), "utf8");
// Strips /* */ and // comments so explanatory notes do not trip the checks.
const code = (rel) => read(rel).replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1");

function walk(dir, out = []) {
  for (const name of readdirSync(join(ROOT, dir))) {
    const rel = `${dir}/${name}`;
    if (statSync(join(ROOT, rel)).isDirectory()) walk(rel, out);
    else if (/\.(js|jsx|mjs)$/.test(name)) out.push(rel);
  }
  return out;
}
const sources = [...walk("src"), ...walk("scripts")];

test("authorization never trusts user-editable user_metadata.role", () => {
  for (const file of sources) {
    const src = code(file);
    assert.ok(!/user_metadata\??\.role/.test(src), `${file} reads user_metadata.role`);
    assert.ok(!/user_metadata:\s*\{\s*role/.test(src), `${file} writes role into user_metadata`);
  }
});

test("no code passes a user id to auth.admin.signOut (it requires the user's JWT)", () => {
  for (const file of sources) {
    assert.ok(!code(file).includes("admin.signOut("), `${file} calls admin.signOut`);
  }
});

test("server-generated auth links avoid hash-fragment flows", () => {
  for (const file of sources) {
    const src = code(file);
    assert.ok(!src.includes("resetPasswordForEmail("), `${file} uses resetPasswordForEmail`);
    assert.ok(!src.includes("inviteUserByEmail("), `${file} uses inviteUserByEmail`);
  }
});

test("browser-safe helpers stay free of Node built-ins and client pages do not import server security", () => {
  assert.ok(!/from\s+["']node:/.test(read("src/lib/safe-helpers.js")));
  for (const file of sources.filter((f) => f.startsWith("src/pages/") && !f.startsWith("src/pages/api/"))) {
    assert.ok(!/from\s+["']@\/lib\/security["']/.test(read(file)), `${file} imports node-only @/lib/security`);
  }
});

test("role assignment is guarded against privilege escalation", () => {
  for (const file of ["src/pages/api/admin/staff.js", "src/pages/api/admin/users.js"]) {
    assert.ok(read(file).includes("resolveGrantableRoles("), `${file} assigns roles without the grant check`);
  }
});

test("one-time auth links are redacted from email logs and confirm GET does not consume tokens", () => {
  assert.ok(read("src/lib/supabase/authLinks.js").match(/redactVariables:\s*\["action_url"\]/g)?.length >= 2);
  const confirm = read("src/pages/api/auth/confirm.js");
  const getBranch = confirm.slice(confirm.indexOf('req.method === "GET"'), confirm.indexOf('req.method !== "POST"'));
  assert.ok(!getBranch.includes("verifyOtp"), "GET must not verify (email scanners would burn the token)");
});

test("session revocation function is service-role only", () => {
  const sql = read("supabase/migrations/20261226_enterprise_platform.sql");
  assert.match(sql, /REVOKE ALL ON FUNCTION public\.revoke_user_sessions\(UUID\) FROM PUBLIC, anon, authenticated/);
  assert.match(sql, /SECURITY DEFINER\s+SET search_path = ''/);
});

test("managing another user requires holding all of that user's permissions", () => {
  const staff = code("src/pages/api/admin/staff.js");
  assert.equal(staff.match(/assertCanManageUser\(/g)?.length, 2, "staff PUT and DELETE must both check the target");
  assert.ok(code("src/pages/api/admin/users.js").includes("assertCanManageUser("));
  const grants = code("src/lib/supabase/roleGrants.js");
  assert.ok(grants.includes("ignoreStatus: true"), "suspended targets must be judged by their real permissions");
});

test("message bodies are kept only for pending retries and never exposed by the logs API", () => {
  const svc = code("src/lib/email/service.js");
  assert.match(svc, /message_body: delivery\.status === "retrying" \? variables\.message_body : undefined/);
  assert.ok(svc.includes("scrubbedMetadata"));
  assert.ok(code("src/pages/api/admin/email-logs.js").includes("message_body: undefined"));
});

test("forgot-password responds in uniform minimum time", () => {
  assert.match(code("src/pages/api/auth/forgot-password.js"), /MIN_RESPONSE_MS - \(Date\.now\(\) - started\)/);
});

test("production CSP never allows eval; only next dev relaxes it", async () => {
  const { createRequire } = await import("node:module");
  const require = createRequire(import.meta.url);
  const configPath = require.resolve("../next.config.js");
  const cspFor = async (env) => {
    const previous = process.env.NODE_ENV;
    process.env.NODE_ENV = env;
    delete require.cache[configPath];
    try {
      const headers = await require(configPath).headers();
      return headers.flatMap((h) => h.headers).find((h) => h.key === "Content-Security-Policy").value;
    } finally {
      process.env.NODE_ENV = previous;
      delete require.cache[configPath];
    }
  };
  const prod = await cspFor("production");
  assert.ok(!prod.includes("unsafe-eval"), "production CSP must not allow eval");
  assert.ok(prod.includes("upgrade-insecure-requests"));
  assert.ok((await cspFor("development")).includes("'unsafe-eval'"));
});
