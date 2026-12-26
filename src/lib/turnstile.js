/**
 * Verifies a Cloudflare Turnstile token server-side.
 * Returns { ok: true } or { ok: false, error: string }.
 * Skips verification if TURNSTILE_SECRET_KEY is not set (development).
 */
export async function verifyTurnstile(token) {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) {
    // Dev mode: skip verification.
    return { ok: true };
  }
  if (!token) return { ok: false, error: "Security check required." };
  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ secret, response: token }),
    });
    const data = await res.json();
    return data.success ? { ok: true } : { ok: false, error: "Security check failed. Please try again." };
  } catch {
    return { ok: false, error: "Could not verify security check." };
  }
}
