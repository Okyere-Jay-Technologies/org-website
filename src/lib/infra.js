/**
 * Pure infrastructure helpers shared by API routes and unit tests (no path aliases).
 */

export function isValidRevalidatePath(path) {
  return typeof path === "string" && path.startsWith("/") && !path.startsWith("//") && !path.includes("..");
}

export function isAuthorizedCron(authHeader, secret = process.env.CRON_SECRET) {
  if (!secret) return false;
  return authHeader === `Bearer ${secret}`;
}

export function getCutoffIso(retentionDays = 180, now = new Date()) {
  const days = Number.isFinite(retentionDays) && retentionDays > 0 ? retentionDays : 180;
  return new Date(now.getTime() - days * 24 * 60 * 60 * 1000).toISOString();
}
