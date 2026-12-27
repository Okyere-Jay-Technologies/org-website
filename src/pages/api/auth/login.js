/**
 * POST /api/auth/login  { email, password, next? }
 * Signs a staff member in on the server and starts a server-side admin session.
 *
 * - Same-site requests only, rate limited per IP and per email address (slows password guessing).
 * - Supabase checks the password (and refuses banned, that is suspended, accounts).
 * - Only accounts with an active staff profile and dashboard access get a session. Any other
 *   account is signed straight back out, so a public Supabase sign-up never reaches the admin.
 * - The Supabase tokens and the session id go into httpOnly cookies that end with the browser.
 * - Replies say "incorrect email or password" for every credential failure (no account probing).
 */
import { guardPost } from "@/lib/apiGuard";
import { appendSetCookie, createAdminSession, sessionCookie } from "@/lib/adminSession";
import { hasPermission } from "@/lib/rbac";
import { rateLimit, sha256Hex } from "@/lib/rateLimit";
import { isCrossSiteWrite } from "@/lib/requestOrigin";
import { adminRedirectPath } from "@/lib/safe-helpers";
import { resolveUserAccess } from "@/lib/supabase/auth";
import { logAudit } from "@/lib/supabase/cms";
import { getSupabaseAdminClient, getSupabaseServerClient } from "@/lib/supabase/server";

const ipLimiter = rateLimit({ name: "login-ip", window: 15 * 60_000, max: 10 });
// Per address too, so guesses spread over many IPs still lock that one account for a while.
const emailLimiter = rateLimit({ name: "login-email", window: 15 * 60_000, max: 5 });
// Every failure takes at least this long, so timing does not reveal which check failed.
const MIN_FAILURE_MS = 800;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (!guardPost(req, res, { maxBytes: 4 * 1024 })) return;
  if (isCrossSiteWrite(req)) return res.status(403).json({ error: "Cross-site request refused." });

  const email = String(req.body?.email ?? "").trim().toLowerCase();
  const password = typeof req.body?.password === "string" ? req.body.password : "";
  if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !password || password.length > 200) {
    return res.status(400).json({ error: "Enter your email address and password." });
  }

  if (!(await ipLimiter.consume(req, res)) || !(await emailLimiter.consume(req, null, email))) {
    return res.status(429).json({ error: "Too many sign-in attempts. Please wait 15 minutes and try again." });
  }

  const supabase = getSupabaseServerClient(req, res);
  const admin = getSupabaseAdminClient();
  if (!supabase || !admin) return res.status(503).json({ error: "Sign-in is not available right now." });

  const started = Date.now();
  const fail = async (status, error, reason) => {
    // Logged without the address: a hash lets repeated attempts be correlated in the logs.
    console.warn("[auth] login refused", { reason, account: (await sha256Hex(email)).slice(0, 12) });
    await sleep(Math.max(0, MIN_FAILURE_MS - (Date.now() - started)));
    return res.status(status).json({ error });
  };

  const { data, error } = await supabase.auth.signInWithPassword({ email, password }).catch(() => ({ data: null, error: true }));
  const user = data?.user;
  if (error || !user) return fail(401, "Incorrect email or password.", "credentials");

  const access = await resolveUserAccess(user);
  if (access.status !== "active" || !hasPermission(access.permissions, "dashboard.view")) {
    await supabase.auth.signOut({ scope: "local" }).catch(() => null);
    await logAudit({ user, action: "login_refused", table: "auth.users", recordId: user.id, summary: `status: ${access.status}` });
    return fail(403, "This account does not have access to the admin area.", access.status);
  }

  const token = await createAdminSession(admin, { userId: user.id, req });
  if (!token) {
    await supabase.auth.signOut({ scope: "local" }).catch(() => null);
    return res.status(503).json({ error: "Could not start a session. Please try again." });
  }
  appendSetCookie(res, sessionCookie(token));
  await logAudit({ user, role: access.role, action: "login", table: "admin_sessions", recordId: user.id });
  return res.status(200).json({ ok: true, redirect: adminRedirectPath(req.body?.next) });
}
