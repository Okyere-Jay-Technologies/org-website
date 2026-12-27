/**
 * Enterprise Role-Based Access Control (RBAC) model.
 * Pure module (no path aliases) so API routes, middleware, UI and unit tests share
 * one single source of truth.
 *
 * Security model:
 * - Least-privilege defaults for every new account.
 * - Explicit user-level `deny` overrides ALWAYS win over role grants and `allow` overrides.
 * - No hardcoded permission checks in UI or API routes — always query hasPermission().
 * - Privilege escalation guard prevents actors from granting permissions they do not hold.
 */

export const MODULE_DEFINITIONS = [
  { key: "dashboard", label: "Dashboard", actions: ["view"] },
  { key: "users", label: "User management", actions: ["view", "create", "edit", "delete", "manage"] },
  { key: "staff", label: "Staff management", actions: ["view", "create", "edit", "update", "delete", "assign", "manage"] },
  { key: "roles", label: "Roles & permissions", actions: ["view", "create", "edit", "delete", "assign", "manage"] },
  { key: "jobs", label: "Job management", actions: ["view", "create", "edit", "update", "delete", "publish", "unpublish"] },
  { key: "applications", label: "Job applications", actions: ["view", "review", "approve", "reject", "download", "export", "delete"] },
  { key: "contacts", label: "Contact enquiries", actions: ["view", "review", "reply", "edit", "delete", "export"] },
  { key: "messages", label: "Messages & communications", actions: ["view", "create", "edit", "delete", "manage"] },
  { key: "newsletter", label: "Newsletter & alerts", actions: ["view", "send", "delete"] },
  { key: "emails", label: "Email templates & logs", actions: ["view", "edit", "configure", "manage"] },
  { key: "notifications", label: "Notifications & reminders", actions: ["view", "create", "manage"] },
  { key: "reports", label: "Reports & analytics", actions: ["view", "export"] },
  { key: "content", label: "Content management", actions: ["view", "create", "edit", "update", "delete", "publish", "unpublish", "upload"] },
  { key: "settings", label: "System settings", actions: ["view", "configure", "manage"] },
  { key: "security", label: "Security settings", actions: ["view", "configure", "manage"] },
  { key: "audit", label: "Audit logs", actions: ["view", "export"] },
];

export const SENSITIVE_PERMISSIONS = new Set([
  "roles.manage",
  "roles.create",
  "roles.edit",
  "roles.delete",
  "roles.assign",
  "staff.delete",
  "staff.manage",
  "users.delete",
  "users.manage",
  "security.configure",
  "security.manage",
  "settings.configure",
  "settings.manage",
  "applications.download",
  "applications.export",
  "audit.view",
  "audit.export",
  "emails.configure",
]);

export const ALL_PERMISSIONS = MODULE_DEFINITIONS.flatMap((mod) =>
  mod.actions.map((action) => {
    const key = `${mod.key}.${action}`;
    return {
      key,
      module: mod.key,
      action,
      label: `${action.charAt(0).toUpperCase() + action.slice(1)} ${mod.label.toLowerCase()}`,
      description: `Allows user to ${action} in ${mod.label}.`,
      is_sensitive: SENSITIVE_PERMISSIONS.has(key),
    };
  }),
);

export const VALID_PERMISSION_KEYS = new Set(ALL_PERMISSIONS.map((p) => p.key));

/** Least-privilege default role definitions (system roles). */
export const DEFAULT_ROLES = [
  {
    slug: "super_admin",
    name: "Super Administrator",
    description: "Unrestricted platform ownership including security, RBAC and audit controls.",
    is_system: true,
    permissions: ALL_PERMISSIONS.map((p) => p.key),
  },
  {
    slug: "admin",
    name: "Administrator",
    description: "Full operational administration across staff, RBAC, content, HR, emails and settings.",
    is_system: true,
    permissions: ALL_PERMISSIONS.map((p) => p.key),
  },
  {
    slug: "editor",
    name: "Content Editor",
    description: "Manages website content, publishing and contact enquiries without staff or security access.",
    is_system: true,
    permissions: [
      "dashboard.view",
      "content.view",
      "content.create",
      "content.edit",
      "content.update",
      "content.delete",
      "content.publish",
      "content.unpublish",
      "content.upload",
      "contacts.view",
      "contacts.review",
      "contacts.reply",
      "contacts.edit",
      "messages.view",
      "newsletter.view",
      "newsletter.send",
      "notifications.view",
      "reports.view",
    ],
  },
  {
    slug: "hr",
    name: "HR & Recruitment",
    description: "Manages job listings, recruitment pipeline and applicant CVs only.",
    is_system: true,
    permissions: [
      "dashboard.view",
      "jobs.view",
      "jobs.create",
      "jobs.edit",
      "jobs.update",
      "jobs.delete",
      "jobs.publish",
      "jobs.unpublish",
      "applications.view",
      "applications.review",
      "applications.approve",
      "applications.reject",
      "applications.download",
      "applications.export",
      "newsletter.view",
      "newsletter.send",
      "notifications.view",
      "notifications.create",
    ],
  },
  {
    slug: "support",
    name: "Support Agent",
    description: "Reviews incoming contact enquiries and messages without editing site content or staff.",
    is_system: true,
    permissions: ["dashboard.view", "contacts.view", "contacts.review", "contacts.reply", "messages.view", "notifications.view"],
  },
  {
    slug: "viewer",
    name: "Read-Only Viewer",
    description: "Least-privilege default role: dashboard view only until explicitly granted more.",
    is_system: true,
    permissions: ["dashboard.view", "notifications.view"],
  },
];

export const DEFAULT_ROLE_MAP = Object.fromEntries(DEFAULT_ROLES.map((r) => [r.slug, r.permissions]));

/**
 * Computes effective permission keys from active role grants and user-specific overrides.
 * Explicit `deny` overrides ALWAYS win over role grants and `allow` overrides.
 *
 * @param {{
 *   rolePermissions?: Iterable<string>,
 *   overrides?: Array<{ permission_key: string, effect: 'allow' | 'deny' }>,
 * }} input
 * @returns {string[]} sorted unique effective permission keys
 */
export function computeEffectivePermissions({ rolePermissions = [], overrides = [] } = {}) {
  const effective = new Set();
  for (const key of rolePermissions) {
    if (VALID_PERMISSION_KEYS.has(key)) effective.add(key);
  }
  const denies = new Set();
  for (const ov of overrides) {
    if (!ov || !VALID_PERMISSION_KEYS.has(ov.permission_key)) continue;
    if (ov.effect === "allow") effective.add(ov.permission_key);
    else if (ov.effect === "deny") denies.add(ov.permission_key);
  }
  for (const key of denies) effective.delete(key);
  return [...effective].sort();
}

export function hasPermission(effectivePermissions, required) {
  if (!required) return true;
  if (!effectivePermissions) return false;
  const set = effectivePermissions instanceof Set ? effectivePermissions : new Set(effectivePermissions);
  return set.has(required);
}

export function hasAnyPermission(effectivePermissions, requiredList = []) {
  if (!requiredList.length) return true;
  return requiredList.some((perm) => hasPermission(effectivePermissions, perm));
}

/**
 * Anti-privilege-escalation check: an actor may only grant permissions they already hold,
 * unless they hold `roles.manage` + `security.manage` (super-level governance).
 */
export function canGrantPermissions(actorPermissions, targetPermissions = []) {
  const actor = actorPermissions instanceof Set ? actorPermissions : new Set(actorPermissions ?? []);
  const invalid = [];
  const forbidden = [];
  for (const key of targetPermissions) {
    if (!VALID_PERMISSION_KEYS.has(key)) invalid.push(key);
    else if (!actor.has(key)) forbidden.push(key);
  }
  return { ok: invalid.length === 0 && forbidden.length === 0, invalid, forbidden };
}

/** Filters an object to only allowed keys (prevents mass assignment). */
export function sanitizeFields(payload, allowedKeys = []) {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) return {};
  const allowed = new Set(allowedKeys);
  const out = {};
  for (const [key, value] of Object.entries(payload)) {
    if (allowed.has(key) && value !== undefined) out[key] = value;
  }
  return out;
}

/** Validates user-supplied slug values. */
export function isValidSlug(value) {
  return typeof value === "string" && /^[a-z0-9][a-z0-9-_]{1,80}$/.test(value);
}
