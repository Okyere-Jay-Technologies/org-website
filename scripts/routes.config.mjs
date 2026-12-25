/**
 * Configuration for scripts/check-routes.mjs.
 *
 * Baseline: the routes that exist on the rebuild branch right now (Axtra template).
 * Later tasks replace this list with the company routes and turn on the stricter checks.
 */
const templatePages = [
  "about", "blog", "blog-details", "blog-v2", "career", "category", "contact",
  "creative-agency", "design-studio", "digital-agency", "digital-marketing", "error",
  "faq", "job-details", "modern-agency", "personal-portfolio", "portfolio",
  "portfolio-details", "portfolio-v2", "portfolio-v3", "portfolio-v4", "portfolio-v5",
  "service", "service-details", "service-v2", "service-v3", "service-v4", "service-v5",
  "service-v6", "startup-agency", "team", "team-details",
];

export default {
  routes: ["/", ...templatePages.flatMap((page) => [`/${page}`, `/${page}-dark`])],
  // Follow internal links found on each page.
  crawl: false,
  // Strings (case-insensitive) or RegExps that must never appear in rendered HTML.
  banned: [],
  // Fail on href="#" and empty href attributes.
  forbidEmptyHash: false,
  // Per-route checks: { match: "/path" | RegExp, require: [RegExp], forbid: [RegExp] }.
  rules: [],
};
