/**
 * Configuration for scripts/check-routes.mjs.
 */
import { BANNED } from "../tests/banned.mjs";
import { posts } from "../src/data/posts.js";
import { roles } from "../src/data/careers.js";
import { projects } from "../src/data/projects.js";
import { services } from "../src/data/services.js";

const companyRoutes = [
  "/",
  "/about",
  "/leadership",
  "/impact",
  "/partners",
  "/gallery",
  "/industries",
  "/projects",
  ...projects.map((project) => `/projects/${project.slug}`),
  "/blog",
  "/faq",
  "/contact",
  "/careers",
  ...roles.map((r) => `/careers/${r.slug}`),
  "/privacy",
  "/terms",
  ...posts.map((post) => `/blog/${post.slug}`),
  "/services",
  ...services.map((service) => `/services/${service.slug}`),
];

export default {
  routes: companyRoutes,
  // Follow internal links found on each page.
  crawl: true,
  // Strings (case-insensitive) or RegExps that must never appear in rendered HTML.
  banned: BANNED,
  // Fail on href="#" and empty href attributes.
  forbidEmptyHash: true,
  // Per-route checks: { match: "/path" | RegExp, require: [RegExp], forbid: [RegExp] }.
  rules: [
    {
      match: "/",
      require: [/Sample project/, /<h1\b/, /rel="canonical" href="https:\/\/www\.okyerejayconsult\.tech\/"/],
    },
    {
      match: /^\/services\/[a-z-]+$/,
      require: [/<h1\b/, /Capabilities/, /Often combined with/, /rel="canonical" href="https:\/\/www\.okyerejayconsult\.tech\/services\//],
    },
    { match: "/about", require: [/John Okyere/, /Placeholder/, /<h1\b/, /href="\/leadership"/] },
    { match: "/partners", require: [/Partner logo/, /Client logo/, /Placeholder logos/, /Become a partner/] },
    { match: "/gallery", require: [/Placeholder image/, /aria-pressed="true"/] },
    { match: "/industries", require: [/<h1\b/, /Services we bring/, /href="\/services\/cybersecurity"/] },
    { match: "/projects", require: [/<h1\b/, /Sample projects/, /href="\/projects\/sample-cloud-migration"/] },
    {
      match: /^\/projects\/sample-/,
      require: [/<h1\b/, /Sample project/, /name="robots" content="noindex/, /What an engagement like this involves/, /href="\/services\//],
    },
    { match: "/faq", require: [/<h1\b/, /FAQPage/, /Working with us/, /Services and industries/, /About the company/] },
    {
      match: "/privacy",
      require: [/<h1\b/, /Privacy Policy/, /hello@okyerejayconsult\.tech/, /Effective and last updated/, /Data Protection Act, 2012/, /Data Protection Commission/],
      forbid: [/>Draft</],
    },
    {
      match: "/terms",
      require: [/<h1\b/, /Terms of Use/, /hello@okyerejayconsult\.tech/, /Effective and last updated/, /laws of the Republic of Ghana/],
      forbid: [/>Draft</],
    },
    { match: "/contact", require: [/<h1\b/, /Send message/, /hello@okyerejayconsult\.tech/, /\+233/] },
    { match: "/careers", require: [/<h1\b/, /Sample roles/, /Open positions/, /Why join us/] },
    {
      match: /^\/careers\/sample-/,
      require: [/<h1\b/, /Sample role/, /name="robots" content="noindex/, /Apply for this role/],
    },
    { match: "/blog", require: [/<h1\b/, /Sample articles/, /href="\/blog\/sample-security-basics"/] },
    {
      match: /^\/blog\/sample-/,
      require: [/<h1\b/, /Sample article/, /min read/, /name="robots" content="noindex/, /<blockquote/, /More articles/],
      forbid: [/BlogPosting/],
    },
    { match: "/leadership", require: [/John Okyere/, /Chief Executive Officer/, /Placeholder/] },
    { match: "/impact", require: [/To be supplied/, /Placeholder figure/, /Community/, /Training delivered/, /Sustainability/] },
  ],
  // Old template URLs must redirect (status 307 temporary or 308 permanent) to these targets.
  redirects: [
    { from: "/services/ai-data", to: "/services/ai-data-automation", status: 308 },
    { from: "/services/consulting", to: "/services/digital-consulting", status: 308 },
    { from: "/services/emerging-tech", to: "/services/research-development", status: 308 },
    { from: "/digital-agency-dark", to: "/digital-agency" },
    { from: "/digital-agency", to: "/", status: 308 },
    { from: "/digital-marketing", to: "/", status: 308 },
    { from: "/about-dark", to: "/about", status: 308 },
    { from: "/service", to: "/services", status: 308 },
    { from: "/service-v4", to: "/services", status: 308 },
    { from: "/service-details-dark", to: "/service-details", status: 308 },
    { from: "/team", to: "/about#team", status: 308 },
    { from: "/portfolio", to: "/projects", status: 308 },
    { from: "/portfolio-v2", to: "/projects", status: 308 },
    { from: "/portfolio-details", to: "/projects", status: 308 },
    { from: "/blog-details", to: "/blog", status: 308 },
    { from: "/blog-v2", to: "/blog", status: 308 },
    { from: "/insights", to: "/blog", status: 308 },
  ],
  // Error pages: path, expected status and text the page must contain.
  statusPages: [{ path: "/500", status: 500, contains: "Something went wrong on our side" }],
  // These must return the 404 page.
  notFound: ["/this-page-does-not-exist", "/services/not-a-service", "/projects/not-a-project", "/blog/not-a-post", "/api/hello"],
  // Linked pages that are not yet live. The crawler finds them but does not fail on non-200 responses.
  skipLinked: [],
};
