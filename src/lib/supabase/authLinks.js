/**
 * Server-only helpers that create one-time Supabase auth links and deliver them through the
 * platform's own branded templates (logged, rate-limited by callers).
 *
 * Why not resetPasswordForEmail / inviteUserByEmail?
 * Called from the server with the service-role client, those produce links that carry tokens in
 * the URL hash fragment (or need a PKCE verifier stored in the user's browser), which our cookie
 * based SSR session cannot consume. admin.generateLink returns a hashed token WITHOUT sending
 * mail; /api/auth/confirm then verifies it server-side and sets the session cookie.
 */
import { createHmac, timingSafeEqual } from "node:crypto";
import { sendTemplatedEmail } from "@/lib/email/service";

export const CONFIRM_TYPES = ["recovery", "invite"];
/** How long an emailed link works. Supabase's own one-time token may expire sooner. */
export const LINK_LIFETIME_MS = { recovery: 60 * 60_000, invite: 24 * 60 * 60_000 };

function linkKey(env = process.env) {
  return env.AUTH_LINK_SECRET || env.SUPABASE_SERVICE_ROLE_KEY || "";
}

/** HMAC over type, token and expiry, so the expiry in the link cannot be changed. */
export function signConfirmLink(type, tokenHash, exp, env = process.env) {
  return createHmac("sha256", linkKey(env)).update(`auth-link:${type}:${tokenHash}:${exp}`).digest("base64url");
}

/** Returns null when the link is genuine and unexpired, otherwise "expired" or "invalid". */
export function confirmLinkProblem({ type, tokenHash, exp, sig }, now = Date.now(), env = process.env) {
  const expiry = Number(exp);
  if (!linkKey(env) || !Number.isFinite(expiry) || typeof sig !== "string" || !/^[A-Za-z0-9_-]{43}$/.test(sig)) return "invalid";
  const expected = Buffer.from(signConfirmLink(type, tokenHash, expiry, env));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return "invalid";
  if (expiry * 1000 <= now || expiry * 1000 - now > (LINK_LIFETIME_MS[type] ?? 0) + 60_000) return "expired";
  return null;
}

export function getSiteUrl() {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.okyerejayconsult.tech").replace(/\/+$/, "");
}

export function buildConfirmUrl(type, tokenHash, now = Date.now()) {
  const exp = Math.floor((now + (LINK_LIFETIME_MS[type] ?? 0)) / 1000);
  const sig = signConfirmLink(type, tokenHash, exp);
  return `${getSiteUrl()}/api/auth/confirm?type=${encodeURIComponent(type)}&token_hash=${encodeURIComponent(tokenHash)}&exp=${exp}&sig=${sig}`;
}

/**
 * Sends a password-reset link if the account exists. Never throws and never reveals existence.
 * @returns {Promise<{ sent: boolean }>}
 */
export async function sendRecoveryEmail(supabase, email) {
  try {
    const { data, error } = await supabase.auth.admin.generateLink({ type: "recovery", email });
    const tokenHash = data?.properties?.hashed_token;
    if (error || !tokenHash) return { sent: false };
    const mail = await sendTemplatedEmail({
      templateKey: "password_reset",
      to: email,
      redactVariables: ["action_url"],
      variables: {
        user_name: data.user?.user_metadata?.full_name || "there",
        user_email: email,
        action_url: buildConfirmUrl("recovery", tokenHash),
      },
    });
    return { sent: Boolean(mail?.ok) };
  } catch {
    return { sent: false };
  }
}

/**
 * Creates the auth user (unconfirmed) and sends ONE branded invitation containing an activation
 * link. The trusted role lives in app_metadata (only writable with the service role).
 * @returns {Promise<{ userId?: string, error?: string, emailStatus?: string }>}
 */
export async function inviteStaffUser(supabase, { email, fullName = "", roleSlug, roleName }) {
  const { data, error } = await supabase.auth.admin.generateLink({
    type: "invite",
    email,
    options: { data: { full_name: fullName } },
  });
  if (error) return { error: error.message };
  const userId = data?.user?.id;
  const tokenHash = data?.properties?.hashed_token;
  if (!userId || !tokenHash) return { error: "Could not create invitation link." };

  await supabase.auth.admin.updateUserById(userId, { app_metadata: { role: roleSlug } });

  const mail = await sendTemplatedEmail({
    templateKey: "staff_invitation",
    to: email,
    redactVariables: ["action_url"],
    variables: {
      user_name: fullName || email,
      user_email: email,
      role_name: roleName || roleSlug,
      action_url: buildConfirmUrl("invite", tokenHash),
    },
  }).catch(() => ({ status: "failed" }));

  return { userId, emailStatus: mail?.status ?? "failed" };
}
