/**
 * Generates /sitemap.xml at build time.
 * Excludes noindex pages (sample projects, sample blog posts, sample careers).
 */
import { site } from "@/data/site";
import { getProjects, getPosts, getRoles } from "@/lib/content";

const BASE = site.url;

function url(path, { priority = 0.7, changefreq = "monthly" } = {}) {
  return `  <url>
    <loc>${BASE}${path}</loc>
    <changefreq>${changefreq}</changefreq>
    <priority>${priority}</priority>
  </url>`;
}

export default function Sitemap() {
  // getServerSideProps returns the XML; this component is never rendered.
  return null;
}

export async function getServerSideProps({ res }) {
  const [projects, posts, roles] = await Promise.all([getProjects(), getPosts(), getRoles()]);

  const staticPages = [
    url("/", { priority: 1.0, changefreq: "weekly" }),
    url("/about"),
    url("/services", { priority: 0.9 }),
    url("/industries"),
    url("/projects"),
    url("/blog"),
    url("/careers"),
    url("/partners"),
    url("/gallery"),
    url("/leadership"),
    url("/impact"),
    url("/faq"),
    url("/contact"),
    url("/book", { priority: 0.6 }),
    url("/privacy", { priority: 0.4 }),
    url("/terms", { priority: 0.4 }),
  ];

  const servicePages = [
    "ai-data-automation", "software-engineering", "digital-platforms", "cloud-devops",
    "cybersecurity", "iot", "digital-consulting", "training", "bpo", "research-development",
  ].map((slug) => url(`/services/${slug}`, { priority: 0.8 }));

  const projectPages = projects.filter((p) => !p.sample).map((p) => url(`/projects/${p.slug}`, { priority: 0.6 }));
  const postPages = posts.filter((p) => !p.sample).map((p) => url(`/blog/${p.slug}`, { priority: 0.6, changefreq: "yearly" }));
  const rolePages = roles.filter((r) => !r.sample).map((r) => url(`/careers/${r.slug}`, { priority: 0.6 }));

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${[...staticPages, ...servicePages, ...projectPages, ...postPages, ...rolePages].join("\n")}
</urlset>`;

  res.setHeader("Content-Type", "application/xml; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=3600, s-maxage=3600");
  res.write(xml);
  res.end();
  return { props: {} };
}
