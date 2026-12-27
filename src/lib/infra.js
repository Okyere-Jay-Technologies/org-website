/**
 * Pure infrastructure helpers shared by API routes and unit tests (no path aliases).
 */

export function isValidRevalidatePath(path) {
  return typeof path === "string" && path.startsWith("/") && !path.startsWith("//") && !path.includes("..");
}

/** Constant-time string comparison (pure JS, so this file stays safe to import anywhere). */
function safeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string") return false;
  let diff = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    diff |= (a.charCodeAt(i % (a.length || 1)) || 0) ^ (b.charCodeAt(i % (b.length || 1)) || 0);
  }
  return diff === 0;
}

/** Vercel Cron sends `Authorization: Bearer <CRON_SECRET>`. Secrets under 16 chars are refused. */
export function isAuthorizedCron(authHeader, secret = process.env.CRON_SECRET) {
  if (typeof secret !== "string" || secret.length < 16) return false;
  return safeEqual(String(authHeader ?? ""), `Bearer ${secret}`);
}

export function getCutoffIso(retentionDays = 180, now = new Date()) {
  const days = Number.isFinite(retentionDays) && retentionDays > 0 ? retentionDays : 180;
  return new Date(now.getTime() - days * 24 * 60 * 60 * 1000).toISOString();
}
