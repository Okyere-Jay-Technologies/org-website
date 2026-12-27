/**
 * /api/auth/confirm — consumes one-time recovery / invitation links.
 *
 * GET  renders a tiny "Continue" page and does NOT consume the token. Email security scanners
 *      pre-fetch links; consuming on GET would burn the one-time token before the user clicks.
 * POST verifies the token hash server-side (verifyOtp), sets the session cookies, marks invited
 *      staff as active, starts an admin session and redirects to /admin/profile?reset=1 so the
 *      user sets a password. A verified account that is not active staff gets no admin session.
 */
import { CONFIRM_TYPES, confirmLinkProblem } from "@/lib/supabase/authLinks";
import { escapeHtml } from "@/lib/email/templates";
import { rateLimit } from "@/lib/rateLimit";
import { appendSetCookie, createAdminSession, sessionCookie } from "@/lib/adminSession";
import { resolveUserAccess } from "@/lib/supabase/auth";
import { logAudit } from "@/lib/supabase/cms";
import { getSupabaseAdminClient, getSupabaseServerClient } from "@/lib/supabase/server";

const limiter = rateLimit({ name: "auth-confirm", window: 15 * 60_000, max: 20 });
const TOKEN_RE = /^[A-Za-z0-9_-]{16,256}$/;

// Links carry a signed expiry (exp, sig); an expired or altered link is refused before Supabase.
function readParams(source) {
  const type = String(source?.type ?? "");
  const tokenHash = String(source?.token_hash ?? "");
  const exp = String(source?.exp ?? "");
  const sig = String(source?.sig ?? "");
  if (!CONFIRM_TYPES.includes(type) || !TOKEN_RE.test(tokenHash)) return null;
  if (confirmLinkProblem({ type, tokenHash, exp, sig })) return null;
  return { type, tokenHash, exp, sig };
}

function sendPage(res, status, title, bodyHtml) {
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", "no-store, max-age=0");
  res.setHeader("X-Robots-Tag", "noindex, nofollow");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.status(status).send(`<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(title)}</title>
<style>body{font-family:system-ui,sans-serif;background:#0b1220;color:#e6edf7;display:grid;place-items:center;min-height:100vh;margin:0}
main{max-width:420px;padding:32px;background:#111a2e;border-radius:12px;text-align:center}
button,a.btn{display:inline-block;margin-top:16px;padding:12px 24px;border:0;border-radius:8px;background:#2f6bff;color:#fff;font-size:16px;cursor:pointer;text-decoration:none}</style>
</head><body><main><h1>${escapeHtml(title)}</h1>${bodyHtml}</main></body></html>`);
}

function sendExpired(res) {
  return sendPage(
    res,
    400,
    "Link invalid or expired",
    `<p>This link has already been used or has expired. Request a new one from the sign-in page.</p>
<a class="btn" href="/login">Go to sign in</a>`,
  );
}

export default async function handler(req, res) {
  if (req.method === "GET") {
    const params = readParams(req.query);
    if (!params) return sendExpired(res);
    const label = params.type === "invite" ? "Activate your account" : "Reset your password";
    return sendPage(
      res,
      200,
      label,
      `<p>Click continue to verify this link and choose a new password.</p>
<form method="post" action="/api/auth/confirm">
<input type="hidden" name="type" value="${escapeHtml(params.type)}">
<input type="hidden" name="token_hash" value="${escapeHtml(params.tokenHash)}">
<input type="hidden" name="exp" value="${escapeHtml(params.exp)}">
<input type="hidden" name="sig" value="${escapeHtml(params.sig)}">
<button type="submit">Continue</button></form>`,
    );
  }

  if (req.method !== "POST") {
    res.setHeader("Allow", "GET,POST");
    return res.status(405).json({ error: "Method not allowed." });
  }
  if (!(await limiter.consume(req, res))) return sendPage(res, 429, "Too many attempts", "<p>Please wait a few minutes and try again.</p>");

  const params = readParams(req.body);
  if (!params) return sendExpired(res);

  const supabase = getSupabaseServerClient(req, res);
  if (!supabase) return sendPage(res, 503, "Sign-in unavailable", "<p>Authentication is not configured.</p>");

  const { data, error } = await supabase.auth.verifyOtp({ type: params.type, token_hash: params.tokenHash });
  if (error || !data?.user) return sendExpired(res);

  const admin = getSupabaseAdminClient();
  if (params.type === "invite") {
    await admin
      ?.from("staff_profiles")
      .update({ status: "active", updated_at: new Date().toISOString() })
      .eq("user_id", data.user.id)
      .eq("status", "invited")
      .then(null, () => null);
  }

  const access = await resolveUserAccess(data.user);
  const token = access.status === "active" ? await createAdminSession(admin, { userId: data.user.id, req }) : null;
  if (!token) {
    await supabase.auth.signOut({ scope: "local" }).catch(() => null);
    return sendPage(res, 403, "No admin access", `<p>This account is not an active staff account. Ask an administrator for access.</p>
<a class="btn" href="/login">Go to sign in</a>`);
  }
  appendSetCookie(res, sessionCookie(token));
  await logAudit({ user: data.user, role: access.role, action: `login_${params.type}_link`, table: "admin_sessions", recordId: data.user.id });
  res.setHeader("Location", "/admin/profile?reset=1");
  return res.status(303).end();
}
