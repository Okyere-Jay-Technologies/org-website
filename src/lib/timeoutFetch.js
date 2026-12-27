/**
 * fetch with a hard timeout, for clients that otherwise wait forever (Supabase REST, auth, storage).
 * A hung upstream then fails fast with a TimeoutError instead of holding a serverless function open
 * until the platform kills it. A caller's own AbortSignal still works alongside the timeout.
 * Pure (no path aliases, no node: imports): safe in the browser, middleware and tests.
 */
export function timeoutFetch(ms, baseFetch) {
  return (input, init = {}) => {
    const doFetch = baseFetch ?? globalThis.fetch;
    const timeout = AbortSignal.timeout(ms);
    let signal = timeout;
    if (init.signal) {
      signal = typeof AbortSignal.any === "function" ? AbortSignal.any([init.signal, timeout]) : init.signal;
    }
    return doFetch(input, { ...init, signal });
  };
}

/** Timeouts used across the app, in ms. */
export const TIMEOUTS = {
  middleware: 5_000, // runs before every admin page; keep it short
  api: 10_000, // Supabase calls from API routes and getServerSideProps
  storage: 20_000, // CV uploads (up to 3 MB) and signed URLs
  browser: 15_000, // admin dashboard calls from the browser
};

/**
 * Supabase login cookie settings: httpOnly (page scripts cannot read or steal the tokens; only the
 * server signs in and out), Secure in production, and no expiry date (see browserSessionCookie).
 */
export function authCookieOptions(env = process.env) {
  return {
    path: "/",
    sameSite: "lax",
    secure: env.NODE_ENV === "production",
    httpOnly: true,
  };
}

/**
 * @supabase/ssr always writes its cookies with a 400-day Max-Age, whatever cookieOptions say, which
 * keeps a login alive across browser restarts. This drops the expiry (Max-Age 0, a deletion, is
 * kept) so the cookie ends when the browser closes, and forces httpOnly.
 */
export function browserSessionCookie(options = {}, env = process.env) {
  const { maxAge, expires, ...rest } = options ?? {};
  return {
    ...rest,
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    ...(maxAge === 0 ? { maxAge: 0 } : {}),
  };
}
