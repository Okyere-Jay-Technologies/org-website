/**
 * Comprehensive staff onboarding & lifecycle management API.
 * Enforces granular RBAC permissions, least-privilege defaults ('viewer'),
 * anti-privilege-escalation, self-deactivation prevention, immediate revocation,
 * password resets, session sign-out, and full audit logging.
 */
import { canGrantPermissions, sanitizeFields } from "@/lib/rbac";
import { assertCanManageUser, resolveGrantableRoles } from "@/lib/supabase/roleGrants";
import { requireApiPermission } from "@/lib/supabase/auth";
import { inviteStaffUser, sendRecoveryEmail } from "@/lib/supabase/authLinks";
import { logAudit } from "@/lib/supabase/cms";
import { getSupabaseAdminClient } from "@/lib/supabase/server";
import { revokeAllSessions } from "@/lib/supabase/sessions";
import { revokeUserAdminSessions } from "@/lib/adminSession";

const ALLOWED_STATUSES = ["invited", "active", "suspended", "deactivated"];


export default async function handler(req, res) {
  const supabase = getSupabaseAdminClient();

  switch (req.method) {
    case "GET": {
      const session = await requireApiPermission(req, res, ["staff.view", "users.view"]);
      if (!session) return;
      if (!supabase) return res.status(503).json({ error: "Supabase service role client is not configured." });

      const [{ data: authList, error: uErr }, { data: profiles }, { data: assignments }, { data: overrides }] = await Promise.all([
        supabase.auth.admin.listUsers(),
        supabase.from("staff_profiles").select("*"),
        supabase.from("user_role_assignments").select("user_id, role_id, rbac_roles!inner(slug, name)"),
        supabase.from("user_permission_overrides").select("user_id, effect, reason, permissions!inner(key)"),
      ]);

      if (uErr) return res.status(500).json({ error: uErr.message });

      const profileMap = new Map((profiles ?? []).map((p) => [p.user_id, p]));
      const roleMap = new Map();
      for (const a of assignments ?? []) {
        const list = roleMap.get(a.user_id) ?? [];
        if (a.rbac_roles?.slug) list.push({ id: a.role_id, slug: a.rbac_roles.slug, name: a.rbac_roles.name });
        roleMap.set(a.user_id, list);
      }
      const overrideMap = new Map();
      for (const o of overrides ?? []) {
        const list = overrideMap.get(o.user_id) ?? [];
        if (o.permissions?.key) list.push({ permission_key: o.permissions.key, effect: o.effect, reason: o.reason ?? "" });
        overrideMap.set(o.user_id, list);
      }

      const staff = (authList?.users ?? []).map((u) => {
        const prof = profileMap.get(u.id);
        const banned = Boolean(u.banned_until && new Date(u.banned_until) > new Date());
        return {
          id: u.id,
          email: u.email,
          full_name: prof?.full_name ?? u.user_metadata?.full_name ?? "",
          job_title: prof?.job_title ?? "",
          department: prof?.department ?? "",
          phone: prof?.phone ?? "",
          status: prof?.status ?? (banned ? "deactivated" : "active"),
          last_sign_in_at: u.last_sign_in_at ?? null,
          last_active_at: prof?.last_active_at ?? u.last_sign_in_at ?? null,
          roles: roleMap.get(u.id) ?? (u.app_metadata?.role ? [{ slug: u.app_metadata.role, name: u.app_metadata.role }] : []),
          overrides: overrideMap.get(u.id) ?? [],
        };
      });
      return res.json(staff);
    }

    case "POST": {
      const session = await requireApiPermission(req, res, ["staff.create", "users.create"]);
      if (!session) return;
      if (!supabase) return res.status(503).json({ error: "Supabase service role client is not configured." });

      const { email, full_name = "", job_title = "", department = "", role_slug = "viewer" } = req.body ?? {};
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return res.status(400).json({ error: "Valid email address is required." });
      }

      const grant = await resolveGrantableRoles(supabase, [role_slug], session.permissions);
      if (grant.error) return res.status(grant.status).json({ error: grant.error, forbidden: grant.forbidden });
      const roleRow = grant.rows[0];

      const invite = await inviteStaffUser(supabase, {
        email: String(email).trim().toLowerCase(),
        fullName: full_name,
        roleSlug: roleRow.slug,
        roleName: roleRow.name,
      });
      if (invite.error) return res.status(400).json({ error: invite.error });
      const userId = invite.userId;

      await supabase.from("staff_profiles").upsert(
        { user_id: userId, email, full_name, job_title, department, status: "invited" },
        { onConflict: "user_id" },
      );
      await supabase.from("user_role_assignments").upsert(
        { user_id: userId, role_id: roleRow.id, assigned_by: session.user.id },
        { onConflict: "user_id,role_id" },
      );

      await logAudit({ user: session.user, role: session.role, action: "invite", table: "staff_profiles", recordId: userId, summary: `${email} (${role_slug})` });
      return res.status(201).json({ id: userId, email, status: "invited", role_slug: roleRow.slug, emailStatus: invite.emailStatus });
    }

    case "PUT": {
      const session = await requireApiPermission(req, res, ["staff.edit", "staff.manage", "staff.assign"]);
      if (!session) return;
      if (!supabase) return res.status(503).json({ error: "Supabase service role client is not configured." });

      const { id, action, role_slugs, overrides } = req.body ?? {};
      if (!id) return res.status(400).json({ error: "id required." });
      const target = await assertCanManageUser(supabase, session, id);
      if (!target.ok) return res.status(target.status).json({ error: target.error, forbidden: target.forbidden });

      if (action === "reset_password") {
        const { data: targetUser } = await supabase.auth.admin.getUserById(id);
        if (!targetUser?.user?.email) return res.status(404).json({ error: "User not found." });
        const sent = await sendRecoveryEmail(supabase, targetUser.user.email);
        await logAudit({ user: session.user, role: session.role, action: "reset_password", table: "staff_profiles", recordId: id, summary: targetUser.user.email });
        return res.json({ ok: true, message: sent.sent ? "Password reset email sent." : "Reset requested, but the email could not be delivered. Check email logs." });
      }

      if (action === "revoke_sessions") {
        const revoked = await revokeAllSessions(supabase, id);
        if (!revoked.ok) return res.status(500).json({ error: `Could not revoke sessions: ${revoked.error}` });
        await logAudit({ user: session.user, role: session.role, action: "revoke_sessions", table: "staff_profiles", recordId: id });
        return res.json({ ok: true, message: "Sessions revoked." });
      }

      // Validate every privilege change BEFORE writing anything, so a rejected request is a no-op.
      let grantedRoles = null;
      if (Array.isArray(role_slugs)) {
        const grant = await resolveGrantableRoles(supabase, role_slugs, session.permissions);
        if (grant.error) return res.status(grant.status).json({ error: grant.error, forbidden: grant.forbidden });
        grantedRoles = grant.rows;
      }
      if (Array.isArray(overrides)) {
        const allowKeys = overrides.filter((o) => o.effect === "allow").map((o) => o.permission_key);
        const check = canGrantPermissions(session.permissions, allowKeys);
        if (!check.ok) {
          return res.status(403).json({ error: "Cannot grant override permissions you do not hold.", forbidden: check.forbidden });
        }
      }

      const profPatch = sanitizeFields(req.body, ["full_name", "job_title", "department", "phone", "bio", "status"]);
      if (profPatch.status && !ALLOWED_STATUSES.includes(profPatch.status)) {
        return res.status(400).json({ error: "Invalid account status." });
      }
      if ((profPatch.status === "suspended" || profPatch.status === "deactivated") && id === session.user.id) {
        return res.status(400).json({ error: "You cannot suspend or deactivate your own account." });
      }

      if (Object.keys(profPatch).length > 0) {
        const { data: authUser } = await supabase.auth.admin.getUserById(id);
        await supabase.from("staff_profiles").upsert(
          { user_id: id, email: authUser?.user?.email ?? "", ...profPatch, updated_at: new Date().toISOString() },
          { onConflict: "user_id" },
        );
        if (profPatch.status === "suspended" || profPatch.status === "deactivated") {
          await supabase.auth.admin.updateUserById(id, { ban_duration: "876000h" });
          await revokeAllSessions(supabase, id);
          await revokeUserAdminSessions(supabase, id, { reason: `account_${profPatch.status}` });
        } else if (profPatch.status === "active") {
          await supabase.auth.admin.updateUserById(id, { ban_duration: "none" });
        }
      }

      if (grantedRoles) {
        const roleRows = grantedRoles;
        await supabase.from("user_role_assignments").delete().eq("user_id", id);
        if (roleRows.length) {
          await supabase.from("user_role_assignments").insert(
            roleRows.map((r) => ({ user_id: id, role_id: r.id, assigned_by: session.user.id })),
          );
        }
        // app_metadata is service-role-only; never trust user_metadata for authorization.
        await supabase.auth.admin.updateUserById(id, { app_metadata: { role: roleRows[0]?.slug ?? null } });
      }

      if (Array.isArray(overrides)) {
        const keys = overrides.map((o) => o.permission_key).filter(Boolean);
        await supabase.from("user_permission_overrides").delete().eq("user_id", id);
        if (keys.length > 0) {
          const { data: permRows } = await supabase.from("permissions").select("id, key").in("key", keys);
          const idByKey = new Map((permRows ?? []).map((p) => [p.key, p.id]));
          const toInsert = overrides
            .filter((o) => idByKey.has(o.permission_key) && ["allow", "deny"].includes(o.effect))
            .map((o) => ({
              user_id: id,
              permission_id: idByKey.get(o.permission_key),
              effect: o.effect,
              reason: String(o.reason ?? "").slice(0, 240),
              assigned_by: session.user.id,
            }));
          if (toInsert.length > 0) await supabase.from("user_permission_overrides").insert(toInsert);
        }
      }

      await logAudit({ user: session.user, role: session.role, action: "update", table: "staff_profiles", recordId: id, summary: Object.keys(profPatch).concat(role_slugs ? ["roles"] : [], overrides ? ["overrides"] : []).join(",") });
      return res.json({ ok: true, id });
    }

    case "DELETE": {
      const session = await requireApiPermission(req, res, "staff.delete");
      if (!session) return;
      if (!supabase) return res.status(503).json({ error: "Supabase service role client is not configured." });
      const { id } = req.body ?? {};
      if (!id) return res.status(400).json({ error: "id required." });
      if (id === session.user.id) return res.status(400).json({ error: "You cannot delete your own account." });
      const target = await assertCanManageUser(supabase, session, id);
      if (!target.ok) return res.status(target.status).json({ error: target.error, forbidden: target.forbidden });

      await supabase.from("staff_profiles").delete().eq("user_id", id);
      await supabase.auth.admin.deleteUser(id);
      await logAudit({ user: session.user, role: session.role, action: "delete", table: "staff_profiles", recordId: id });
      return res.status(204).end();
    }

    default:
      res.setHeader("Allow", "GET,POST,PUT,DELETE");
      return res.status(405).json({ error: "Method not allowed" });
  }
}
