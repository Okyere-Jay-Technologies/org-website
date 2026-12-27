/**
 * Server-side Supabase helpers for API routes and getServerSideProps.
 * Returns null clients when Supabase is not configured.
 */
import { createServerClient } from "@supabase/ssr";
import { TIMEOUTS, authCookieOptions, browserSessionCookie, timeoutFetch } from "../timeoutFetch.js";

/** Anon client — for auth operations. */
export function getSupabaseServerClient(req, res) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return createServerClient(url, key, {
    global: { fetch: timeoutFetch(TIMEOUTS.api) },
    cookieOptions: authCookieOptions(),
    cookies: {
      getAll() {
        return Object.entries(req.cookies ?? {}).map(([name, value]) => ({ name, value }));
      },
      setAll(toSet) {
        const existing = res.getHeader("Set-Cookie") ?? [];
        const existing_arr = Array.isArray(existing) ? existing : [String(existing)].filter(Boolean);
        const newCookies = toSet.map(({ name, value, options }) => {
          const opts = browserSessionCookie(options);
          const parts = [`${name}=${value}`];
          if (opts.maxAge !== undefined && opts.maxAge !== null) parts.push(`Max-Age=${opts.maxAge}`);
          if (opts.path) parts.push(`Path=${opts.path}`);
          if (opts.httpOnly) parts.push("HttpOnly");
          if (opts.secure) parts.push("Secure");
          if (opts.sameSite) parts.push(`SameSite=${opts.sameSite}`);
          return parts.join("; ");
        });
        // A later write of the same cookie replaces an earlier one in this response.
        const names = new Set(toSet.map(({ name }) => `${name}=`));
        res.setHeader("Set-Cookie", [...existing_arr.filter((c) => ![...names].some((n) => c.startsWith(n))), ...newCookies]);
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
  // The longer storage timeout covers CV uploads; everything else answers well within it.
  return createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
    global: { fetch: timeoutFetch(TIMEOUTS.storage) },
  });
}
