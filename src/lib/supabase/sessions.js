/**
 * Revokes every session (and refresh token) of a user via the service-role-only
 * public.revoke_user_sessions() SQL function (see supabase/migrations).
 * Note: supabase.auth.admin.signOut() expects the user's JWT, not a user id, so it cannot be
 * used to sign out another user.
 * @returns {Promise<{ ok: boolean, removed?: number, error?: string }>}
 */
export async function revokeAllSessions(supabase, userId) {
  if (!supabase || !userId) return { ok: false, error: "Not configured." };
  const { data, error } = await supabase.rpc("revoke_user_sessions", { target_user: userId });
  if (error) return { ok: false, error: error.message };
  return { ok: true, removed: typeof data === "number" ? data : 0 };
}
