/**
 * /api/admin/sessions — the signed-in user's own open admin sessions.
 * GET: list them (device, sign-in time, last activity; the current one is marked).
 * DELETE { id }: end one other session. DELETE { others: true }: end all but this one.
 */
import { listUserAdminSessions, revokeUserAdminSessions } from "@/lib/adminSession";
import { requireApiPermission } from "@/lib/supabase/auth";
import { logAudit } from "@/lib/supabase/cms";
import { getSupabaseAdminClient } from "@/lib/supabase/server";

export default async function handler(req, res) {
  const session = await requireApiPermission(req, res, "dashboard.view");
  if (!session) return;
  const db = getSupabaseAdminClient();

  if (req.method === "GET") {
    const rows = await listUserAdminSessions(db, session.user.id);
    return res.json({ items: rows.map((row) => ({ ...row, current: row.id === session.sessionId })) });
  }

  if (req.method === "DELETE") {
    const { id, others } = req.body ?? {};
    if (others === true) {
      await revokeUserAdminSessions(db, session.user.id, { exceptId: session.sessionId, reason: "signed_out_elsewhere" });
      await logAudit({ user: session.user, role: session.role, action: "sign_out_others", table: "admin_sessions", recordId: session.user.id });
      return res.json({ ok: true });
    }
    if (typeof id !== "string" || !/^[0-9a-f-]{36}$/i.test(id)) return res.status(400).json({ error: "Session id required." });
    if (id === session.sessionId) return res.status(400).json({ error: "Use Sign out to end this session." });
    // Scoped to the user's own sessions: another user's id matches nothing.
    await db.from("admin_sessions").update({ revoked_at: new Date().toISOString(), revoked_reason: "signed_out_elsewhere" }).eq("id", id).eq("user_id", session.user.id).is("revoked_at", null);
    await logAudit({ user: session.user, role: session.role, action: "sign_out_session", table: "admin_sessions", recordId: id });
    return res.json({ ok: true });
  }

  res.setHeader("Allow", "GET,DELETE");
  return res.status(405).json({ error: "Method not allowed." });
}
