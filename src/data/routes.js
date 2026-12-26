/**
 * Routes that exist right now. Navigation and footer links to a page that is not
 * live yet fall back to an interim target (a section on the homepage), so the
 * site never links to a missing page. Add a route here when its page ships.
 */
export const LIVE_ROUTES = new Set([
  "/",
  "/about",
  "/services",
  "/leadership",
  "/impact",
  "/partners",
  "/gallery",
  "/industries",
  "/projects",
  "/blog",
  "/faq",
  "/contact",
  "/book",
  "/careers",
  "/privacy",
  "/terms",
]);

/** Dynamic route families that are live, for example "/services/[slug]". */
export const LIVE_PREFIXES = ["/services/", "/projects/", "/blog/", "/careers/"];

export function isLive(href) {
  const path = href.split("#")[0].split("?")[0] || "/";
  return LIVE_ROUTES.has(path) || LIVE_PREFIXES.some((prefix) => path.startsWith(prefix));
}

/** Picks the page when it is live, otherwise the interim target, otherwise null (hide the link). */
export function resolveLink({ href, interim = null }) {
  if (isLive(href)) return href;
  return interim;
}
