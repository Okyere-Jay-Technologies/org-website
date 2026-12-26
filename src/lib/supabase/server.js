/**
 * Server-side Supabase helpers for API routes and getServerSideProps.
 * Returns null clients when Supabase is not configured.
 */
import { createServerClient } from "@supabase/ssr";

/** Anon client — for auth operations. */
export function getSupabaseServerClient(req, res) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return createServerClient(url, key, {
    cookies: {
      getAll() {
        return Object.entries(req.cookies ?? {}).map(([name, value]) => ({ name, value }));
      },
      setAll(toSet) {
        const existing = res.getHeader("Set-Cookie") ?? [];
        const existing_arr = Array.isArray(existing) ? existing : [String(existing)].filter(Boolean);
        const newCookies = toSet.map(({ name, value, options }) => {
          const opts = options ?? {};
          const parts = [`${name}=${value}`];
          if (opts.maxAge !== undefined && opts.maxAge !== null) parts.push(`Max-Age=${opts.maxAge}`);
          if (opts.path) parts.push(`Path=${opts.path}`);
          if (opts.httpOnly) parts.push("HttpOnly");
          if (opts.secure) parts.push("Secure");
          if (opts.sameSite) parts.push(`SameSite=${opts.sameSite}`);
          return parts.join("; ");
        });
        res.setHeader("Set-Cookie", [...existing_arr, ...newCookies]);
      },
    },
  });
}

/** Service-role client — only for admin API routes. Never expose to the browser. */
export function getSupabaseAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  // Dynamic import avoids bundling the service role key into browser chunks.
  const { createClient } = require("@supabase/supabase-js");
  return createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
}
