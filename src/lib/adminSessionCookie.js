/**
 * The admin session cookie, kept dependency-free so the edge middleware can import it.
 * See adminSession.js for how sessions are created and checked.
 */

/** `__Host-` makes the browser refuse the cookie unless it is Secure, host-only and Path=/. */
export function sessionCookieName(env = process.env) {
  return env.NODE_ENV === "production" ? "__Host-ojt_sid" : "ojt_sid";
}

/** No Max-Age/Expires: a browser-session cookie. Lax still blocks it on cross-site POSTs. */
export function sessionCookie(token, { clear = false, env = process.env } = {}) {
  const parts = [`${sessionCookieName(env)}=${clear ? "" : token}`, "Path=/", "HttpOnly", "SameSite=Lax"];
  if (env.NODE_ENV === "production") parts.push("Secure");
  if (clear) parts.push("Max-Age=0");
  return parts.join("; ");
}
