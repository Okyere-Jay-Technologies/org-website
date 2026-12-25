/**
 * Configuration for scripts/check-routes.mjs.
 *
 * Company pages get the full content checks. The Axtra template pages are still
 * reachable until Task 10 moves them to _unused/; they are only checked for a 200.
 */
import { LEGACY_ROUTES } from "../src/lib/legacyRoutes.js";
import { BANNED } from "../tests/banned.mjs";
import { services } from "../src/data/services.js";

const companyRoutes = ["/", "/about", "/services", ...services.map((service) => `/services/${service.slug}`)];

export default {
  routes: [...companyRoutes, ...LEGACY_ROUTES],
  // Follow internal links found on company pages.
  crawl: true,
  // Which pages get the banned-string and empty-link checks.
  checkContent: (path) => !LEGACY_ROUTES.has(path),
  // Strings (case-insensitive) or RegExps that must never appear in rendered HTML.
  banned: BANNED,
  // Fail on href="#" and empty href attributes.
  forbidEmptyHash: true,
  // Per-route checks: { match: "/path" | RegExp, require: [RegExp], forbid: [RegExp] }.
  rules: [
    { match: /^\/services\/[a-z-]+$/, require: [/<h1\b/, /Capabilities/, /Often combined with/, /rel="canonical" href="https:\/\/okyerejayconsult\.tech\/services\//] },
    { match: "/about", require: [/John Okyere/, /Placeholder/, /<h1\b/] },
    {
      match: "/",
      require: [/Sample project/, /<h1\b/, /rel="canonical" href="https:\/\/okyerejayconsult\.tech\/"/],
    },
  ],
};
