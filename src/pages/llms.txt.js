/**
 * /llms.txt: a plain-text summary of the company for AI search assistants (llmstxt.org format):
 * who we are, where we work, services and the main pages. Built from the live content.
 */
import { getServices, getSite } from "@/lib/content";

export default function LlmsTxt() {
  return null;
}

export async function getServerSideProps({ res }) {
  const [site, services] = await Promise.all([getSite(), getServices()]);
  const base = site.url.replace(/\/+$/, "");
  const regions = (site.regions ?? []).map((r) => r.name).join(", ");
  const lines = [
    `# ${site.name}`,
    "",
    `> ${site.description}`,
    "",
    `- Headquarters: ${[site.address?.street, site.address?.city, site.address?.country].filter(Boolean).join(", ")}`,
    regions ? `- Regions served: ${regions} (remote delivery worldwide)` : null,
    `- Contact: ${site.email}, ${site.phone?.display ?? ""}`,
    `- Book a call: ${base}/book`,
    "",
    "## Services",
    ...services.map((s) => `- [${s.title}](${base}/services/${s.slug}): ${s.summary}`),
    "",
    "## Company",
    `- [About](${base}/about)`,
    `- [Industries](${base}/industries)`,
    `- [Projects](${base}/projects)`,
    `- [Leadership](${base}/leadership)`,
    `- [Careers](${base}/careers)`,
    `- [Blog](${base}/blog)`,
    `- [FAQ](${base}/faq)`,
    `- [Contact](${base}/contact)`,
  ].filter((l) => l !== null);
  res.setHeader("Content-Type", "text/plain; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=3600, s-maxage=3600");
  res.write(`${lines.join("\n")}\n`);
  res.end();
  return { props: {} };
}
