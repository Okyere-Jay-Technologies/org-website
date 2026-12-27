/** @type {import('next').NextConfig} */

// `next dev` needs eval() for Fast Refresh, and runs on plain http://localhost where
// upgrade-insecure-requests makes Safari/WebKit upgrade every request to HTTPS and fail.
// Production builds use neither, so the production CSP stays strict.
const isDev = process.env.NODE_ENV === "development";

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
  { source: "/contact-v2", destination: "/contact", permanent: true },
];

const nextConfig = {
  reactStrictMode: true,
  // Do not advertise the framework in every response.
  poweredByHeader: false,
  // Pin the project root so a lockfile in a parent folder is not picked up.
  outputFileTracingRoot: __dirname,
  sassOptions: {
    // "legacy-js-api" comes from how Next.js calls Sass, not from our code.
    // "import": the site partials use @import; see src/styles/main.scss.
    silenceDeprecations: ["import", "legacy-js-api"],
    // No BOM/@charset in compressed output. A BOM (added when the CSS holds any non-ASCII
    // character, e.g. content: "\2192") makes the Turbopack production CSS parser fail at 1:2.
    charset: false,
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          // "0" is the current advice: the old XSS auditor could itself be abused, and the CSP below does the job.
          { key: "X-XSS-Protection", value: "0" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
          },
          // Pages opened from this site (or that open it) cannot reach back into its window.
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
          { key: "X-Permitted-Cross-Domain-Policies", value: "none" },
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
          {
            // CSP: allow self + Google Fonts + Google Analytics.
            // Turnstile and GA script domains are included; Cal.com may be framed for bookings. Adjust when adding other third parties.
            key: "Content-Security-Policy",
            value: [
              "default-src 'self'",
              `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""} https://challenges.cloudflare.com https://www.googletagmanager.com https://www.google-analytics.com https://app.cal.com`,
              "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
              "font-src 'self' https://fonts.gstatic.com",
              "img-src 'self' data: https:",
              "connect-src 'self' https://*.supabase.co wss://*.supabase.co https://www.google-analytics.com https://analytics.google.com",
              "frame-src https://challenges.cloudflare.com https://cal.com https://app.cal.com",
              "frame-ancestors 'none'",
              "object-src 'none'",
              "base-uri 'self'",
              "form-action 'self'",
              ...(isDev ? [] : ["upgrade-insecure-requests"]),
            ].join("; "),
          },
        ],
      },
    ];
  },
  async redirects() {
    return [
      // Every "-dark" twin goes to its light page, which then redirects again if needed.
      { source: "/:page-dark", destination: "/:page", permanent: true },
      // Staff sign-in moved to /login; the query (next, reason) is passed through.
      { source: "/admin/login", destination: "/login", permanent: true },
      ...renamedServices,
      ...legacyRedirects,
    ];
  },
};

module.exports = nextConfig;
