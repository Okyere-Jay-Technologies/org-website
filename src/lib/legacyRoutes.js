/**
 * TEMPORARY. Axtra template pages that still render their own layout (RootLayout).
 * _app.js skips SiteLayout for these. Task 10 moves the pages to _unused/ and removes this file.
 */
const templatePages = [
  "about", "blog", "blog-details", "blog-v2", "career", "category", "contact",
  "creative-agency", "design-studio", "digital-agency", "digital-marketing", "error",
  "faq", "job-details", "modern-agency", "personal-portfolio", "portfolio",
  "portfolio-details", "portfolio-v2", "portfolio-v3", "portfolio-v4", "portfolio-v5",
  "service", "service-details", "service-v2", "service-v3", "service-v4", "service-v5",
  "service-v6", "startup-agency", "team", "team-details",
];

// /about is now the company page; only its "-dark" twin is still a template page.
export const LEGACY_ROUTES = new Set(
  templatePages.flatMap((page) => [`/${page}`, `/${page}-dark`]).filter((route) => route !== "/about"),
);
