/**
 * Browser Supabase client (used in React components and pages).
 * Returns null when NEXT_PUBLIC_SUPABASE_URL is not set (CMS not configured yet).
 */
import { createBrowserClient } from "@supabase/ssr";
import { TIMEOUTS, authCookieOptions, timeoutFetch } from "../timeoutFetch.js";

let _client = null;

export function getSupabaseBrowserClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  if (!_client) {
    _client = createBrowserClient(url, key, {
      global: { fetch: timeoutFetch(TIMEOUTS.browser) },
      cookieOptions: authCookieOptions(),
    });
  }
  return _client;
}
