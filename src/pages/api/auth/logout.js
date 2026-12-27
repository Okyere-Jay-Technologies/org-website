/**
 * POST /api/auth/logout  { reason?: "idle" | "expired" }
 * Ends the server-side admin session, revokes the Supabase refresh token and clears both cookies.
 * Works even when the session has already expired, so the browser is always left signed out.
 */
import { guardPost } from "@/lib/apiGuard";
import { appendSetCookie, revokeRequestSession, sessionCookie } from "@/lib/adminSession";
import { isCrossSiteWrite } from "@/lib/requestOrigin";
import { logAudit } from "@/lib/supabase/cms";
import { getSupabaseAdminClient, getSupabaseServerClient } from "@/lib/supabase/server";

const REASONS = new Set(["idle", "expired"]);

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (!guardPost(req, res, { maxBytes: 1024 })) return;
  if (isCrossSiteWrite(req)) return res.status(403).json({ error: "Cross-site request refused." });

  const reason = REASONS.has(req.body?.reason) ? req.body.reason : "sign_out";
  const supabase = getSupabaseServerClient(req, res);
  const user = supabase ? (await supabase.auth.getUser().catch(() => ({ data: null })))?.data?.user ?? null : null;

  await revokeRequestSession(getSupabaseAdminClient(), req, reason);
  if (supabase) await supabase.auth.signOut({ scope: "local" }).catch(() => null);
  appendSetCookie(res, sessionCookie("", { clear: true }));
  if (user) await logAudit({ user, action: reason === "sign_out" ? "logout" : `logout_${reason}`, table: "admin_sessions", recordId: user.id });
  return res.status(200).json({ ok: true });
}
