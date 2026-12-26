/**
 * POST /api/auth/forgot-password
 * Rate-limited password recovery trigger.
 * Never reveals whether an email address exists (prevents user enumeration).
 * The emailed link goes to /api/auth/confirm (see src/lib/supabase/authLinks.js).
 */
import { guardPost } from "@/lib/apiGuard";
import { rateLimit } from "@/lib/rateLimit";
import { sendRecoveryEmail } from "@/lib/supabase/authLinks";
import { getSupabaseAdminClient } from "@/lib/supabase/server";

const limiter = rateLimit({ window: 15 * 60_000, max: 5 });

export default async function handler(req, res) {
  if (!guardPost(req, res)) return;
  if (!limiter.check(req)) {
    return res.status(429).json({ error: "Too many reset attempts. Please wait and try again." });
  }

  const email = String(req.body?.email ?? "").trim().toLowerCase();
  if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: "Please enter a valid email address." });
  }

  const supabase = getSupabaseAdminClient();
  if (supabase) await sendRecoveryEmail(supabase, email);

  return res.status(200).json({
    ok: true,
    message: "If an account exists for that email, a password reset link has been sent.",
  });
}
