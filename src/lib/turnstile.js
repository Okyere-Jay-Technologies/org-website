/**
 * Server-side Cloudflare Turnstile verification (pure; unit-tested).
 *
 * Accepts a token only when siteverify says success AND the token's action matches the form AND
 * its hostname is on the allowlist. Tokens are single-use, so a replayed token fails at siteverify.
 *
 * Env:
 *   TURNSTILE_SECRET_KEY  secret for the widget (never sent to the browser)
 *   NEXT_PUBLIC_TURNSTILE_SITE_KEY  public site key (the widget renders only when set)
 *   TURNSTILE_HOSTNAMES   optional comma-separated allowlist; defaults to the NEXT_PUBLIC_SITE_URL host.
 *                         localhost/127.0.0.1 are added outside production and never allowed in it.
 */
export const SITEVERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
const LOCAL = new Set(["localhost", "127.0.0.1"]);

export function expectedHostnames(env = process.env) {
  const production = env.NODE_ENV === "production";
  const listed = (env.TURNSTILE_HOSTNAMES ?? "")
    .split(",")
    .map((h) => h.trim().toLowerCase())
    .filter(Boolean);
  if (listed.length === 0 && env.NEXT_PUBLIC_SITE_URL) {
    try {
      listed.push(new URL(env.NEXT_PUBLIC_SITE_URL).hostname.toLowerCase());
    } catch {
      // ignore an invalid site URL
    }
  }
  if (!production) LOCAL.forEach((h) => listed.push(h));
  return new Set(production ? listed.filter((h) => !LOCAL.has(h)) : listed);
}

/**
 * @returns {Promise<{ ok: boolean, error?: string, skipped?: boolean, codes?: string[] }>}
 */
export async function verifyTurnstile(token, { action, remoteip, env = process.env, fetchImpl = fetch } = {}) {
  const secret = env.TURNSTILE_SECRET_KEY;
  if (!secret) {
    // Fail closed in production when the widget is live but the secret is missing.
    if (env.NODE_ENV === "production" && env.NEXT_PUBLIC_TURNSTILE_SITE_KEY) {
      console.error("[turnstile] TURNSTILE_SECRET_KEY is missing while the widget is enabled");
      return { ok: false, error: "Security check is unavailable. Please email us directly." };
    }
    return { ok: true, skipped: true };
  }

  if (typeof token !== "string" || token.length === 0 || token.length > 2048) {
    return { ok: false, error: "Please complete the security check." };
  }
  const hostnames = expectedHostnames(env);
  if (hostnames.size === 0) {
    console.error("[turnstile] no expected hostnames configured (set TURNSTILE_HOSTNAMES or NEXT_PUBLIC_SITE_URL)");
    return { ok: false, error: "Security check is unavailable. Please email us directly." };
  }

  let data;
  try {
    const body = new URLSearchParams({ secret, response: token });
    if (remoteip && remoteip !== "unknown") body.set("remoteip", remoteip);
    const res = await fetchImpl(SITEVERIFY_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) return { ok: false, error: "Could not verify the security check. Please try again." };
    data = await res.json();
  } catch {
    return { ok: false, error: "Could not verify the security check. Please try again." };
  }

  const codes = Array.isArray(data?.["error-codes"]) ? data["error-codes"] : [];
  if (codes.includes("invalid-input-secret")) console.error("[turnstile] siteverify rejected the secret (invalid-input-secret)");
  const ok =
    data?.success === true &&
    (!action || data.action === action) &&
    typeof data.hostname === "string" &&
    hostnames.has(data.hostname.toLowerCase());
  return ok ? { ok: true } : { ok: false, error: "Security check failed. Please try again.", codes };
}

/** Client IP for siteverify's remoteip (first X-Forwarded-For entry on Vercel). */
export function clientIp(req) {
  return (String(req.headers?.["x-forwarded-for"] ?? "").split(",")[0].trim() || req.socket?.remoteAddress || "").slice(0, 64);
}
