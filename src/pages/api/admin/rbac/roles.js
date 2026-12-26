/**
 * RBAC Role & Permission management API.
 * Enforces anti-privilege-escalation: actors can only grant permissions they themselves hold.
 */
import { DEFAULT_ROLES, canGrantPermissions, isValidSlug } from "@/lib/rbac";
import { requireApiPermission } from "@/lib/supabase/auth";
import { logAudit } from "@/lib/supabase/cms";
import { getSupabaseAdminClient } from "@/lib/supabase/server";

async function syncRolePermissions(supabase, roleId, permissionKeys) {
  const { data: permRows, error: pErr } = await supabase
    .from("permissions")
    .select("id, key")
    .in("key", permissionKeys);
  if (pErr) return { error: pErr };

  await supabase.from("role_permissions").delete().eq("role_id", roleId);
  if (permRows?.length) {
    const { error } = await supabase
      .from("role_permissions")
      .insert(permRows.map((p) => ({ role_id: roleId, permission_id: p.id })));
    if (error) return { error };
  }
  return { error: null };
}

export default async function handler(req, res) {
  const supabase = getSupabaseAdminClient();

  switch (req.method) {
    case "GET": {
      const session = await requireApiPermission(req, res, ["roles.view", "staff.view"]);
      if (!session) return;
      if (!supabase) return res.json(DEFAULT_ROLES.map((r, i) => ({ id: r.slug, ...r, is_active: true, sort_order: i })));

      const { data: roles, error } = await supabase.from("rbac_roles").select("*").order("name", { ascending: true });
      if (error || !roles?.length) {
        return res.json(DEFAULT_ROLES.map((r) => ({ id: r.slug, ...r, is_active: true })));
      }
      const { data: rp } = await supabase.from("role_permissions").select("role_id, permissions!inner(key)");
      const byRole = new Map();
      for (const row of rp ?? []) {
        const list = byRole.get(row.role_id) ?? [];
        if (row.permissions?.key) list.push(row.permissions.key);
        byRole.set(row.role_id, list);
      }
      return res.json(roles.map((r) => ({ ...r, permissions: (byRole.get(r.id) ?? []).sort() })));
    }

    case "POST": {
      const session = await requireApiPermission(req, res, "roles.create");
      if (!session) return;
      if (!supabase) return res.status(503).json({ error: "Supabase service role client is not configured." });

      const { name, slug, description = "", permissions = [] } = req.body ?? {};
      const cleanSlug = String(slug || name || "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
      if (!name || !isValidSlug(cleanSlug)) {
        return res.status(400).json({ error: "Valid role name and slug are required." });
      }
      const check = canGrantPermissions(session.permissions, permissions);
      if (!check.ok) {
        return res.status(403).json({ error: "Cannot grant permissions you do not hold.", forbidden: check.forbidden, invalid: check.invalid });
      }

      const { data: role, error } = await supabase
        .from("rbac_roles")
        .insert({ slug: cleanSlug, name: String(name).trim().slice(0, 80), description: String(description).slice(0, 300), is_system: false, is_active: true })
        .select()
        .single();
      if (error) return res.status(400).json({ error: error.message });

      if (permissions.length > 0) {
        const sync = await syncRolePermissions(supabase, role.id, permissions);
        if (sync.error) return res.status(400).json({ error: sync.error.message });
      }

      await logAudit({ user: session.user, role: session.role, action: "create", table: "rbac_roles", recordId: role.id, summary: `${role.slug} (${permissions.length} perms)` });
      return res.status(201).json({ ...role, permissions });
    }

    case "PUT": {
      const session = await requireApiPermission(req, res, "roles.edit");
      if (!session) return;
      if (!supabase) return res.status(503).json({ error: "Supabase service role client is not configured." });

      const { id, name, description, is_active, permissions } = req.body ?? {};
      if (!id) return res.status(400).json({ error: "id required." });

      const { data: existing } = await supabase.from("rbac_roles").select("*").eq("id", id).maybeSingle();
      if (!existing) return res.status(404).json({ error: "Role not found." });
      if (existing.slug === "super_admin" && is_active === false) {
        return res.status(400).json({ error: "The super_admin role cannot be deactivated." });
      }

      const patch = {};
      if (name !== undefined) patch.name = String(name).trim().slice(0, 80);
      if (description !== undefined) patch.description = String(description).slice(0, 300);
      if (is_active !== undefined) patch.is_active = Boolean(is_active);

      if (Object.keys(patch).length > 0) {
        const { error: uErr } = await supabase.from("rbac_roles").update({ ...patch, updated_at: new Date().toISOString() }).eq("id", id);
        if (uErr) return res.status(400).json({ error: uErr.message });
      }

      if (Array.isArray(permissions)) {
        const check = canGrantPermissions(session.permissions, permissions);
        if (!check.ok) {
          return res.status(403).json({ error: "Cannot grant permissions you do not hold.", forbidden: check.forbidden, invalid: check.invalid });
        }
        const sync = await syncRolePermissions(supabase, id, permissions);
        if (sync.error) return res.status(400).json({ error: sync.error.message });
      }

      await logAudit({ user: session.user, role: session.role, action: "update", table: "rbac_roles", recordId: id, summary: `${existing.slug} updated` });
      return res.json({ ok: true, id });
    }

    case "DELETE": {
      const session = await requireApiPermission(req, res, "roles.delete");
      if (!session) return;
      if (!supabase) return res.status(503).json({ error: "Supabase service role client is not configured." });

      const { id } = req.body ?? {};
      if (!id) return res.status(400).json({ error: "id required." });
      const { data: existing } = await supabase.from("rbac_roles").select("slug, is_system").eq("id", id).maybeSingle();
      if (!existing) return res.status(404).json({ error: "Role not found." });
      if (existing.is_system) return res.status(400).json({ error: "System roles cannot be deleted. Deactivate instead if needed." });

      const { error } = await supabase.from("rbac_roles").delete().eq("id", id);
      if (error) return res.status(400).json({ error: error.message });
      await logAudit({ user: session.user, role: session.role, action: "delete", table: "rbac_roles", recordId: id, summary: existing.slug });
      return res.status(204).end();
    }

    default:
      res.setHeader("Allow", "GET,POST,PUT,DELETE");
      return res.status(405).json({ error: "Method not allowed" });
  }
}
