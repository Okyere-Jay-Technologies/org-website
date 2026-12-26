/** @type {import('next').NextConfig} */

// Old Axtra template routes (now in _unused/pages) and where they lead today.
// Entries marked temporary point at an interim target until the Phase 4 page exists;
// switch them to the new page (and to permanent) when it ships.
const TEMPLATE_HOMES = [
  "digital-agency",
  "digital-marketing",
  "creative-agency",
  "startup-agency",
  "design-studio",
  "modern-agency",
  "personal-portfolio",
];

// Service categories renamed when the list grew to ten (see RENAMED_SERVICES in src/data/services.js).
const renamedServices = [
  { source: "/services/ai-data", destination: "/services/ai-data-automation", permanent: true },
  { source: "/services/consulting", destination: "/services/digital-consulting", permanent: true },
  { source: "/services/emerging-tech", destination: "/services/research-development", permanent: true },
];

const legacyRedirects = [
  ...TEMPLATE_HOMES.map((page) => ({ source: `/${page}`, destination: "/", permanent: true })),
  { source: "/service", destination: "/services", permanent: true },
  { source: "/service-v:n(\\d)", destination: "/services", permanent: true },
  { source: "/service-details", destination: "/services", permanent: true },
  { source: "/faq", destination: "/services", permanent: true },
  { source: "/team", destination: "/about#team", permanent: true },
  { source: "/team-details", destination: "/about#team", permanent: true },
  { source: "/career", destination: "/about", permanent: true },
  { source: "/job-details", destination: "/about", permanent: true },
  { source: "/error", destination: "/", permanent: true },
  { source: "/portfolio", destination: "/projects", permanent: true },
  { source: "/portfolio-v:n(\\d)", destination: "/projects", permanent: true },
  { source: "/portfolio-details", destination: "/projects", permanent: true },
  { source: "/blog-v2", destination: "/blog", permanent: true },
  { source: "/blog-details", destination: "/blog", permanent: true },
  { source: "/category", destination: "/blog", permanent: true },
  { source: "/insights", destination: "/blog", permanent: true },
  { source: "/insights/:slug", destination: "/blog/:slug", permanent: true },
  // Temporary until its page ships.
  { source: "/contact", destination: "/", permanent: false },
];

const nextConfig = {
  reactStrictMode: true,
  // Pin the project root so a lockfile in a parent folder is not picked up.
  outputFileTracingRoot: __dirname,
  sassOptions: {
    // "legacy-js-api" comes from how Next.js calls Sass, not from our code.
    // "import": the site partials use @import; see src/styles/main.scss.
    silenceDeprecations: ["import", "legacy-js-api"],
  },
  async redirects() {
    return [
      // Every "-dark" twin goes to its light page, which then redirects again if needed.
      { source: "/:page-dark", destination: "/:page", permanent: true },
      ...renamedServices,
      ...legacyRedirects,
    ];
  },
};

module.exports = nextConfig;
