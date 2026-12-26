import { canGrantPermissions } from "@/lib/rbac";
import { resolveUserAccess } from "./auth";

/**
 * Resolves requested role slugs and blocks privilege escalation: an actor may only assign roles
 * whose every permission they already hold themselves (same rule as permission overrides).
 */
export async function resolveGrantableRoles(supabase, slugs, actorPermissions) {
  const unique = [...new Set(slugs.map((s) => String(s)))];
  if (unique.length === 0) return { rows: [] };
  const { data: roleRows, error } = await supabase.from("rbac_roles").select("id, slug, name, is_active").in("slug", unique);
  if (error) return { status: 500, error: error.message };
  const found = new Set((roleRows ?? []).map((r) => r.slug));
  const missing = unique.filter((s) => !found.has(s));
  if (missing.length) return { status: 400, error: `Unknown role(s): ${missing.join(", ")}` };
  const inactive = roleRows.filter((r) => r.is_active === false).map((r) => r.slug);
  if (inactive.length) return { status: 400, error: `Inactive role(s): ${inactive.join(", ")}` };

  const { data: rpRows, error: rpErr } = await supabase
    .from("role_permissions")
    .select("permissions!inner(key)")
    .in("role_id", roleRows.map((r) => r.id));
  if (rpErr) return { status: 500, error: rpErr.message };
  const keys = [...new Set((rpRows ?? []).map((r) => r.permissions?.key).filter(Boolean))];
  const check = canGrantPermissions(actorPermissions, keys);
  if (!check.ok) {
    return { status: 403, error: "You cannot assign a role that has permissions you do not hold.", forbidden: check.forbidden };
  }
  return { rows: roleRows };
}

/**
 * Target protection: an actor may only manage (edit, suspend, reset, revoke, re-role, delete) a
 * user whose effective permissions are a subset of the actor's own. Uses the target's real
 * permissions even when suspended, so a suspended super admin cannot be reactivated by HR.
 * Managing yourself is always allowed (self-protection rules live in the route).
 */
export async function assertCanManageUser(supabase, session, targetId) {
  if (!targetId) return { status: 400, error: "id required." };
  if (targetId === session.user.id) return { ok: true };
  const { data, error } = await supabase.auth.admin.getUserById(targetId);
  if (error || !data?.user) return { status: 404, error: "User not found." };
  const target = await resolveUserAccess(data.user, { ignoreStatus: true });
  const check = canGrantPermissions(session.permissions, target.permissions ?? []);
  if (check.forbidden.length > 0) {
    return { status: 403, error: "You cannot manage a user who holds permissions you do not have.", forbidden: check.forbidden };
  }
  return { ok: true, targetUser: data.user };
}
