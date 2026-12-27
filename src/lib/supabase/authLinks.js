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
import { sendTemplatedEmail } from "@/lib/email/service";

export const CONFIRM_TYPES = ["recovery", "invite"];

export function getSiteUrl() {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.okyerejayconsult.tech").replace(/\/+$/, "");
}

export function buildConfirmUrl(type, tokenHash) {
  return `${getSiteUrl()}/api/auth/confirm?type=${encodeURIComponent(type)}&token_hash=${encodeURIComponent(tokenHash)}`;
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
