/**
 * POST /api/auth/session — heartbeat from the admin layout while the user is active.
 * Records activity on the server-side session (so typing a long post does not count as idle) and
 * reports when the session ends. 401 means the session is over and the page should sign out.
 */
import { IDLE_MS } from "@/lib/adminSession";
import { isCrossSiteWrite } from "@/lib/requestOrigin";
import { getAdminSession } from "@/lib/supabase/auth";

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed." });
  }
  if (isCrossSiteWrite(req)) return res.status(403).json({ error: "Cross-site request refused." });
  const session = await getAdminSession(req, res, undefined, { touch: "always" });
  if (!session) return res.status(401).json({ error: "Session ended." });
  return res.status(200).json({ ok: true, idleMs: IDLE_MS, expiresAt: session.sessionExpiresAt });
}
