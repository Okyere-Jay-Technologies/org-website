/**
 * Cross-site request check for cookie-authenticated APIs (CSRF defence in depth).
 *
 * Admin sessions travel in cookies, so a page on another site could try to make the admin's browser
 * send a state-changing request. SameSite=Lax cookies already stop most of that; this check refuses
 * any write whose browser-supplied Origin or Sec-Fetch-Site says it came from somewhere else.
 *
 * Requests without either header (server-to-server tools, curl) carry no browser cookies by accident
 * and are allowed; they still need a valid session to do anything.
 * Pure (no path aliases) so tests import it directly.
 */
const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

export function isCrossSiteWrite(req) {
  if (SAFE_METHODS.has(String(req?.method ?? "GET").toUpperCase())) return false;
  const h = req?.headers ?? {};

  const fetchSite = String(h["sec-fetch-site"] ?? "").toLowerCase();
  if (fetchSite === "cross-site" || fetchSite === "same-site") return true;

  const origin = h.origin;
  if (origin === undefined || origin === "") return false;
  if (origin === "null") return true;

  const host = String(h["x-forwarded-host"] ?? h.host ?? "").split(",")[0].trim().toLowerCase();
  try {
    return new URL(origin).host.toLowerCase() !== host;
  } catch {
    return true;
  }
}
