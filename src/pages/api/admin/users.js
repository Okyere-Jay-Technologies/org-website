/**
 * Admin user management (Admin role only):
 * GET    /api/admin/users  -> list users
 * POST   /api/admin/users  -> invite user by email with role
 * PUT    /api/admin/users  -> update role or ban/unban user (blocks self-deactivation)
 */
import { ROLES, getAdminSession } from "@/lib/supabase/auth";
import { logAudit } from "@/lib/supabase/cms";
import { getSupabaseAdminClient } from "@/lib/supabase/server";

const VALID_ROLES = Object.values(ROLES);

export default async function handler(req, res) {
  const session = await getAdminSession(req, res, [ROLES.ADMIN]);
  if (!session) return res.status(401).json({ error: "Unauthorized" });

  const supabase = getSupabaseAdminClient();
  if (!supabase) return res.status(503).json({ error: "Supabase service role client is not configured." });

  switch (req.method) {
    case "GET": {
      const { data, error } = await supabase.auth.admin.listUsers();
      if (error) return res.status(500).json({ error: error.message });
      const users = (data?.users ?? []).map((u) => ({
        id: u.id,
        email: u.email,
        role: u.user_metadata?.role ?? "none",
        disabled: Boolean(u.banned_until && new Date(u.banned_until) > new Date()),
        lastSignInAt: u.last_sign_in_at ?? null,
      }));
      return res.json(users);
    }
    case "POST": {
      const { email, role = ROLES.EDITOR } = req.body ?? {};
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return res.status(400).json({ error: "Valid email address required." });
      }
      if (!VALID_ROLES.includes(role)) {
        return res.status(400).json({ error: "Invalid role." });
      }
      const { data, error } = await supabase.auth.admin.inviteUserByEmail(email, { data: { role } });
      if (error) return res.status(400).json({ error: error.message });
      await logAudit({ user: session.user, role: session.role, action: "invite", table: "auth.users", recordId: data?.user?.id, summary: `${email} (${role})` });
      return res.status(201).json({ id: data?.user?.id, email, role });
    }
    case "PUT": {
      const { id, role, disabled } = req.body ?? {};
      if (!id) return res.status(400).json({ error: "id required." });
      if (disabled === true && id === session.user.id) {
        return res.status(400).json({ error: "You cannot deactivate your own account." });
      }
      const update = {};
      if (role !== undefined) {
        if (!VALID_ROLES.includes(role)) return res.status(400).json({ error: "Invalid role." });
        update.user_metadata = { role };
      }
      if (disabled !== undefined) {
        update.ban_duration = disabled ? "876000h" : "none";
      }
      const { data, error } = await supabase.auth.admin.updateUserById(id, update);
      if (error) return res.status(400).json({ error: error.message });
      await logAudit({ user: session.user, role: session.role, action: "update", table: "auth.users", recordId: id, summary: `role=${role ?? "unchanged"} disabled=${disabled ?? "unchanged"}` });
      return res.json({
        id: data?.user?.id,
        email: data?.user?.email,
        role: data?.user?.user_metadata?.role ?? "none",
        disabled: Boolean(disabled),
      });
    }
    default:
      res.setHeader("Allow", "GET,POST,PUT");
      return res.status(405).json({ error: "Method not allowed" });
  }
}
