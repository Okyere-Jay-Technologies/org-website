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

const limiter = rateLimit({ name: "forgot-ip", window: 15 * 60_000, max: 5 });
// Per address as well, so requests spread over many IPs cannot flood one inbox with reset mail.
const emailLimiter = rateLimit({ name: "forgot-email", window: 60 * 60_000, max: 3 });
// Uniform minimum response time so "account exists" (link generated + email sent) cannot be
// told apart from "no account" by timing. Sends slower than this floor still leak a little.
const MIN_RESPONSE_MS = 1500;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export default async function handler(req, res) {
  if (!guardPost(req, res)) return;
  if (!(await limiter.consume(req, res))) {
    return res.status(429).json({ error: "Too many reset attempts. Please wait and try again." });
  }

  const email = String(req.body?.email ?? "").trim().toLowerCase();
  if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: "Please enter a valid email address." });
  }

  const started = Date.now();
  const supabase = getSupabaseAdminClient();
  // Over the per-address limit the reply stays the same, so it reveals nothing; no mail is sent.
  const underEmailLimit = await emailLimiter.consume(req, null, email);
  if (supabase && underEmailLimit) await sendRecoveryEmail(supabase, email);
  await sleep(Math.max(0, MIN_RESPONSE_MS - (Date.now() - started)));

  return res.status(200).json({
    ok: true,
    message: "If an account exists for that email, a password reset link has been sent.",
  });
}
