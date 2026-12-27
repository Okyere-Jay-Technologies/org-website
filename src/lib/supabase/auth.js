/**
 * Admin authentication & RBAC authorization layer.
 *
 * Security invariants:
 * - Resolves effective permissions from DB RBAC tables (roles + overrides) when seeded.
 * - Immediately blocks suspended/deactivated staff accounts even if their JWT is still valid.
 * - Explicit `deny` overrides always beat role grants and `allow` overrides.
 * - Falls back cleanly to least-privilege DEFAULT_ROLE_MAP[app_metadata.role] if RBAC tables
 *   have not yet been migrated/seeded, so deployments never lock out admins during rollout.
 * - Distinguishes 401 Unauthorized (no session) from 403 Forbidden (lacks permission).
 * - Only staff get in: an account without an active staff profile has no access, even with a
 *   valid Supabase login (Supabase sign-up is public, so anyone can create an account).
 * - A Supabase login is not enough on its own: every request also needs a valid server-side
 *   admin session (see adminSession.js), which ends on sign-out, idle, expiry or revocation.
 * - Fails closed: if the access tables cannot be read, the request gets no permissions.
 */
import { DEFAULT_ROLE_MAP, computeEffectivePermissions, hasAnyPermission, hasPermission } from "@/lib/rbac";
import { getSupabaseAdminClient, getSupabaseServerClient } from "./server";
import { rateLimit } from "@/lib/rateLimit";
import { isCrossSiteWrite } from "@/lib/requestOrigin";
import { appendSetCookie, sessionCookie, validateAdminSession } from "@/lib/adminSession";

// Generous for a person using the dashboard; stops a stolen session or a runaway script.
const adminWriteLimiter = rateLimit({ name: "admin-write", window: 60_000, max: 60 });
const WRITE_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

export const ROLES = { ADMIN: "admin", EDITOR: "editor", HR: "hr", SUPPORT: "support", VIEWER: "viewer" };

const NO_ACCESS = (status, extra = {}) => ({ role: null, roles: [], permissions: [], status, profile: null, source: "db", ...extra });

/** Least-privilege fallback for staff without DB role rows: only a role set by the service role. */
function metadataPermissions(role) {
  return role && DEFAULT_ROLE_MAP[role] ? computeEffectivePermissions({ rolePermissions: DEFAULT_ROLE_MAP[role] }) : [];
}

/**
 * Loads effective permissions and live staff status from Supabase RBAC tables.
 * status: active | invited | suspended | deactivated | no_profile | unavailable.
 */
export async function resolveUserAccess(user, { ignoreStatus = false } = {}) {
  // app_metadata is writable only with the service role. user_metadata is editable by the user
  // themselves (supabase.auth.updateUser), so it must NEVER be trusted for authorization.
  const legacyRole = user?.app_metadata?.role ?? null;
  const adminDb = getSupabaseAdminClient();

  // Without the service role the staff tables cannot be checked, so nobody gets in.
  if (!adminDb || !user?.id) return NO_ACCESS("unavailable");

  try {
    // Check live staff account status (enables immediate revocation/suspension).
    const { data: profile } = await adminDb
      .from("staff_profiles")
      .select("status, full_name, job_title, department, avatar_url")
      .eq("user_id", user.id)
      .maybeSingle();

    if (!profile) return NO_ACCESS("no_profile");
    if (!ignoreStatus && profile.status !== "active") return NO_ACCESS(profile.status ?? "unknown", { profile });

    const { data: assignments, error: aErr } = await adminDb
      .from("user_role_assignments")
      .select("role_id, rbac_roles!inner(slug, is_active)")
      .eq("user_id", user.id);

    if (aErr) return NO_ACCESS("unavailable", { profile });
    if (!assignments || assignments.length === 0) {
      // Staff member without role rows: only a role the service role put in app_metadata counts.
      return { role: legacyRole, roles: legacyRole ? [legacyRole] : [], permissions: metadataPermissions(legacyRole), status: profile.status, profile, source: "metadata_fallback" };
    }

    const activeAssignments = assignments.filter((a) => a.rbac_roles?.is_active !== false);
    const roleIds = activeAssignments.map((a) => a.role_id);
    const roleSlugs = activeAssignments.map((a) => a.rbac_roles?.slug).filter(Boolean);

    const rolePermKeys = [];
    if (roleIds.length > 0) {
      const { data: rpRows } = await adminDb
        .from("role_permissions")
        .select("permissions!inner(key)")
        .in("role_id", roleIds);
      for (const row of rpRows ?? []) {
        if (row.permissions?.key) rolePermKeys.push(row.permissions.key);
      }
    }

    const { data: overrideRows } = await adminDb
      .from("user_permission_overrides")
      .select("effect, permissions!inner(key)")
      .eq("user_id", user.id);

    const overrides = (overrideRows ?? [])
      .filter((r) => r.permissions?.key)
      .map((r) => ({ permission_key: r.permissions.key, effect: r.effect }));

    const permissions = computeEffectivePermissions({ rolePermissions: rolePermKeys, overrides });
    return {
      role: roleSlugs[0] ?? legacyRole,
      roles: roleSlugs,
      permissions,
      status: profile.status,
      profile,
      source: "db",
    };
  } catch {
    return NO_ACCESS("unavailable");
  }
}

/**
 * Returns { user, role, roles, permissions, status, profile, sessionId } or null.
 * Needs a Supabase login, an active staff profile and a valid server-side admin session.
 * When the admin session has ended, its cookie is cleared. `touch: "always"` is for the heartbeat.
 * Backward compatible: if `allowedRoles` is supplied, validates role membership too.
 */
export async function getAdminSession(req, res, allowedRoles, { touch } = {}) {
  const supabase = getSupabaseServerClient(req, res);
  if (!supabase) return null;
  const { data, error } = await supabase.auth.getUser().catch(() => ({ data: null, error: true }));
  const user = data?.user;
  if (error || !user) return null;

  const access = await resolveUserAccess(user);
  if (access.status !== "active") return null;

  const session = await validateAdminSession(getSupabaseAdminClient(), req, user.id, { touch });
  if (!session.ok) {
    if (res && session.reason !== "error") appendSetCookie(res, sessionCookie("", { clear: true }));
    return null;
  }

  if (allowedRoles && !allowedRoles.some((r) => access.roles.includes(r) || access.role === r)) {
    return null;
  }

  return { user, ...access, sessionId: session.id, sessionExpiresAt: session.expiresAt };
}

/**
 * API route guard: refuses cross-site writes (403), enforces authentication (401), a per-user
 * write rate limit (429) and granular RBAC permission (403). Responses are never cached.
 * Pass a single permission string or an array (any match passes).
 */
export async function requireApiPermission(req, res, required) {
  res.setHeader("Cache-Control", "no-store");
  if (isCrossSiteWrite(req)) {
    res.status(403).json({ error: "Cross-site request refused." });
    return null;
  }
  const session = await getAdminSession(req, res);
  if (!session) {
    res.status(401).json({ error: "Unauthorized" });
    return null;
  }
  if (WRITE_METHODS.has(req.method) && !(await adminWriteLimiter.consume(req, res, session.user.id))) {
    res.status(429).json({ error: "Too many changes in a short time. Please wait a minute." });
    return null;
  }
  const ok = Array.isArray(required)
    ? hasAnyPermission(session.permissions, required)
    : hasPermission(session.permissions, required);
  if (!ok) {
    res.status(403).json({ error: "Forbidden: insufficient permissions." });
    return null;
  }
  return session;
}

/**
 * getServerSideProps guard enforcing auth + granular permission (optional).
 * Returns { redirect } when denied, or null to proceed.
 */
export async function requireAdminSession(req, res, allowedRoles) {
  const session = await getAdminSession(req, res, allowedRoles);
  if (!session) return { redirect: { destination: "/login", permanent: false } };
  return null;
}

/**
 * Preferred getServerSideProps guard using granular RBAC permissions.
 * Returns { redirect } or { props: { role, roles, permissions, userEmail } }.
 */
export async function requireAdminPage(req, res, requiredPermission = "dashboard.view") {
  const session = await getAdminSession(req, res);
  if (!session) {
    return { redirect: { destination: `/login?next=${encodeURIComponent(req.url || "/admin")}`, permanent: false } };
  }
  const ok = Array.isArray(requiredPermission)
    ? hasAnyPermission(session.permissions, requiredPermission)
    : hasPermission(session.permissions, requiredPermission);
  if (!ok) {
    return { redirect: { destination: "/admin?denied=1", permanent: false } };
  }
  return {
    props: {
      role: session.role,
      roles: session.roles,
      permissions: session.permissions,
      userEmail: session.user.email ?? "",
    },
  };
}
