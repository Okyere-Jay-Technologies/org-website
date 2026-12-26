/**
 * GET /api/admin/rbac/permissions
 * Returns the structured module permissions matrix and the caller's effective permissions.
 */
import { ALL_PERMISSIONS, MODULE_DEFINITIONS } from "@/lib/rbac";
import { requireApiPermission } from "@/lib/supabase/auth";

export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Method not allowed" });
  }
  const session = await requireApiPermission(req, res, "dashboard.view");
  if (!session) return;

  return res.json({
    modules: MODULE_DEFINITIONS,
    permissions: ALL_PERMISSIONS,
    effectivePermissions: session.permissions,
    roles: session.roles,
    status: session.status,
  });
}
