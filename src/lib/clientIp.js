/**
 * The caller's IP address for rate limiting and Turnstile's remoteip.
 * On Vercel, x-vercel-forwarded-for and x-real-ip are set by the platform and replace anything the
 * client sent, so they are read first. x-forwarded-for is the fallback for other hosts.
 * Pure (no path aliases) so tests import it directly.
 */
export function clientIp(req) {
  const h = req?.headers ?? {};
  const first = (value) => String(value ?? "").split(",")[0].trim();
  return (
    first(h["x-vercel-forwarded-for"]) ||
    first(h["x-real-ip"]) ||
    first(h["x-forwarded-for"]) ||
    req?.socket?.remoteAddress ||
    ""
  ).slice(0, 64);
}
