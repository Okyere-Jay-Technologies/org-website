/**
 * Admin user management, used by /admin/settings. Guarded by RBAC permissions (users.view /
 * users.create / users.edit), so super_admin and admin both pass; the role-grant and target checks below still apply.
 * GET    /api/admin/users  -> list users
 * POST   /api/admin/users  -> invite user by email with role (one branded invite email)
 * PUT    /api/admin/users  -> update role or ban/unban user (blocks self-deactivation)
 *
 * Roles are written to the RBAC tables (source of truth) and mirrored to app_metadata, which only
 * the service role can write. user_metadata is never used for authorization.
 */
import { ROLES, requireApiPermission } from "@/lib/supabase/auth";
import { inviteStaffUser } from "@/lib/supabase/authLinks";
import { logAudit } from "@/lib/supabase/cms";
import { assertCanManageUser, resolveGrantableRoles } from "@/lib/supabase/roleGrants";
import { getSupabaseAdminClient } from "@/lib/supabase/server";
import { revokeAllSessions } from "@/lib/supabase/sessions";

const VALID_ROLES = Object.values(ROLES);

export default async function handler(req, res) {
  if (!["GET", "POST", "PUT"].includes(req.method)) {
    res.setHeader("Allow", "GET,POST,PUT");
    return res.status(405).json({ error: "Method not allowed" });
  }
  const PERMS = { GET: "users.view", POST: "users.create", PUT: "users.edit" };
  const session = await requireApiPermission(req, res, PERMS[req.method]);
  if (!session) return;

  const supabase = getSupabaseAdminClient();
  if (!supabase) return res.status(503).json({ error: "Supabase service role client is not configured." });

  switch (req.method) {
    case "GET": {
      const { data, error } = await supabase.auth.admin.listUsers();
      if (error) return res.status(500).json({ error: error.message });
      const users = (data?.users ?? []).map((u) => ({
        id: u.id,
        email: u.email,
        role: u.app_metadata?.role ?? "none",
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
      const grant = await resolveGrantableRoles(supabase, [role], session.permissions);
      if (grant.error) return res.status(grant.status).json({ error: grant.error, forbidden: grant.forbidden });
      const roleRow = grant.rows[0];

      const invite = await inviteStaffUser(supabase, {
        email: String(email).trim().toLowerCase(),
        roleSlug: roleRow.slug,
        roleName: roleRow.name,
      });
      if (invite.error) return res.status(400).json({ error: invite.error });

      await supabase.from("staff_profiles").upsert({ user_id: invite.userId, email, status: "invited" }, { onConflict: "user_id" });
      await supabase
        .from("user_role_assignments")
        .upsert({ user_id: invite.userId, role_id: roleRow.id, assigned_by: session.user.id }, { onConflict: "user_id,role_id" });

      await logAudit({ user: session.user, role: session.role, action: "invite", table: "auth.users", recordId: invite.userId, summary: `${email} (${role})` });
      return res.status(201).json({ id: invite.userId, email, role, emailStatus: invite.emailStatus });
    }
    case "PUT": {
      const { id, role, disabled } = req.body ?? {};
      if (!id) return res.status(400).json({ error: "id required." });
      if (disabled === true && id === session.user.id) {
        return res.status(400).json({ error: "You cannot deactivate your own account." });
      }
      const target = await assertCanManageUser(supabase, session, id);
      if (!target.ok) return res.status(target.status).json({ error: target.error, forbidden: target.forbidden });

      let roleRow = null;
      if (role !== undefined) {
        if (!VALID_ROLES.includes(role)) return res.status(400).json({ error: "Invalid role." });
        const grant = await resolveGrantableRoles(supabase, [role], session.permissions);
        if (grant.error) return res.status(grant.status).json({ error: grant.error, forbidden: grant.forbidden });
        roleRow = grant.rows[0];
      }

      const update = {};
      if (roleRow) update.app_metadata = { role: roleRow.slug };
      if (disabled !== undefined) update.ban_duration = disabled ? "876000h" : "none";

      const { data, error } = await supabase.auth.admin.updateUserById(id, update);
      if (error) return res.status(400).json({ error: error.message });

      if (roleRow) {
        await supabase.from("user_role_assignments").delete().eq("user_id", id);
        await supabase.from("user_role_assignments").insert({ user_id: id, role_id: roleRow.id, assigned_by: session.user.id });
      }
      if (disabled === true) await revokeAllSessions(supabase, id);

      await logAudit({ user: session.user, role: session.role, action: "update", table: "auth.users", recordId: id, summary: `role=${role ?? "unchanged"} disabled=${disabled ?? "unchanged"}` });
      return res.json({
        id: data?.user?.id,
        email: data?.user?.email,
        role: data?.user?.app_metadata?.role ?? "none",
        disabled: Boolean(disabled),
      });
    }
    default:
      res.setHeader("Allow", "GET,POST,PUT");
      return res.status(405).json({ error: "Method not allowed" });
  }
}
