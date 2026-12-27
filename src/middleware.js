/**
 * Middleware protecting /admin routes.
 * - Adds X-Robots-Tag: noindex, nofollow and Cache-Control: no-store to all /admin responses.
 * - When Supabase is configured, redirects unauthenticated users away from /admin/* (except /admin/login).
 * - When Supabase is not configured, lets pages render their honest "CMS not configured" notice.
 */
import { NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { TIMEOUTS, authCookieOptions, timeoutFetch } from "@/lib/timeoutFetch";

export async function middleware(request) {
  const { pathname } = request.nextUrl;
  const response = NextResponse.next({ request });

  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  response.headers.set("Cache-Control", "no-store, max-age=0");

  if (pathname === "/admin/login") return response;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return response;

  const supabase = createServerClient(url, key, {
    global: { fetch: timeoutFetch(TIMEOUTS.middleware) },
    cookieOptions: authCookieOptions(),
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        for (const { name, value, options } of cookiesToSet) {
          request.cookies.set(name, value);
          response.cookies.set(name, value, options);
        }
      },
    },
  });

  // A timeout or network error counts as signed out: the page redirects to login rather than hanging.
  const user = await supabase.auth
    .getUser()
    .then(({ data }) => data?.user ?? null)
    .catch(() => null);

  if (!user) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/admin/login";
    loginUrl.searchParams.set("next", pathname);
    const redirect = NextResponse.redirect(loginUrl);
    redirect.headers.set("X-Robots-Tag", "noindex, nofollow");
    redirect.headers.set("Cache-Control", "no-store, max-age=0");
    return redirect;
  }

  return response;
}

export const config = {
  matcher: ["/admin", "/admin/:path*"],
};
