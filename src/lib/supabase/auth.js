/**
 * Admin auth helpers.
 * Roles are stored as user metadata: { role: "admin" | "editor" | "hr" }.
 * Returns the authenticated user and their role, or null if not logged in.
 */
import { getSupabaseServerClient } from "./server";

export const ROLES = { ADMIN: "admin", EDITOR: "editor", HR: "hr" };

/**
 * Returns { user, role } or null.
 * Pass an array of allowed roles to restrict access.
 */
export async function getAdminSession(req, res, allowedRoles) {
  const supabase = getSupabaseServerClient(req, res);
  if (!supabase) return null;
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return null;
  const role = user.user_metadata?.role ?? null;
  if (allowedRoles && !allowedRoles.includes(role)) return null;
  return { user, role };
}

/**
 * getServerSideProps guard: redirects to /admin/login when the session is missing.
 * Usage: const session = await requireAdminSession(req, res, context, [ROLES.ADMIN]);
 */
export async function requireAdminSession(req, res, allowedRoles) {
  const session = await getAdminSession(req, res, allowedRoles);
  if (!session) {
    return { redirect: { destination: "/admin/login", permanent: false } };
  }
  return null; // proceed
}
