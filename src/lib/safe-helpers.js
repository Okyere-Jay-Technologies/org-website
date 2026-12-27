/**
 * Browser-safe security helpers (no Node built-ins), so client pages can import them.
 * Server code can keep importing these via "@/lib/security", which re-exports them.
 */

/** Strips CR/LF to defend against email header injection. */
export function stripHeaderControlChars(value) {
  return String(value ?? "").replace(/[\r\n]+/g, " ").trim();
}

/** Ensures redirect target is a safe relative internal path. */
export function safeNextPath(value, fallback = "/admin") {
  if (typeof value !== "string") return fallback;
  if (!value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return fallback;
  return value;
}

/** Where to go after signing in: an /admin path from `next`, otherwise the dashboard. */
export function adminRedirectPath(next) {
  const target = safeNextPath(typeof next === "string" ? next : "", "/admin");
  return target === "/admin" || target.startsWith("/admin/") || target.startsWith("/admin?") ? target : "/admin";
}

/** Validates password strength for staff/user accounts. */
export function validatePasswordPolicy(password) {
  const value = typeof password === "string" ? password : "";
  const errors = [];
  if (value.length < 10) errors.push("At least 10 characters required.");
  if (!/[a-z]/.test(value)) errors.push("Include at least one lowercase letter.");
  if (!/[A-Z]/.test(value)) errors.push("Include at least one uppercase letter.");
  if (!/\d/.test(value)) errors.push("Include at least one number.");
  if (!/[^A-Za-z0-9]/.test(value)) errors.push("Include at least one special character.");
  return { ok: errors.length === 0, errors };
}
