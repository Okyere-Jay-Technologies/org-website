import Head from "next/head";
import { useSiteData } from "@/components/layout/SiteData";
import { socialLinks } from "@/data/site";

/**
 * Page metadata: title, description, canonical URL, Open Graph and Twitter tags.
 * `title` is the page name; the company name is appended. Omit it on the homepage.
 */
export default function Seo({
  title,
  description,
  path = "/",
  image = "/brand/og.png",
  type = "website",
  noindex = false,
  jsonLd = null,
}) {
  const { site } = useSiteData();
  const absolute = (value) => new URL(value, site.url).toString();
  const fullTitle = title ? `${title} | ${site.name}` : site.seoTitle || `${site.name} | ${site.tagline}`;
  const summary = description ?? site.description;
  const canonical = absolute(path.split(/[?#]/)[0]);
  const imageUrl = absolute(image);
  const blocks = jsonLd ? (Array.isArray(jsonLd) ? jsonLd : [jsonLd]) : [];

  return (
    <Head>
      <title>{fullTitle}</title>
      <meta name="description" content={summary} />
      <link rel="canonical" href={canonical} />
      {/* One English site for every region: tell search engines it is meant for all of them. */}
      <link rel="alternate" hrefLang="en" href={canonical} />
      <link rel="alternate" hrefLang="x-default" href={canonical} />
      {noindex && <meta name="robots" content="noindex, follow" />}

      <meta property="og:type" content={type} />
      <meta property="og:site_name" content={site.name} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={summary} />
      <meta property="og:url" content={canonical} />
      <meta property="og:image" content={imageUrl} />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />
      <meta property="og:locale" content="en_US" />

      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={summary} />
      <meta name="twitter:image" content={imageUrl} />

      {blocks.map((block, index) => (
        <script
          key={index}
          type="application/ld+json"
          // Our own data, with "<" escaped so it cannot close the script tag.
          dangerouslySetInnerHTML={{ __html: JSON.stringify(block).replace(/</g, "\\u003c") }}
        />
      ))}
    </Head>
  );
}

/** Regions served, as schema.org places (Continent / Country / Place). */
export function areaServed(site) {
  const regions = site.regions?.length ? site.regions : [{ name: "Worldwide", schemaType: "Place" }];
  return regions.map((r) => ({ "@type": r.schemaType || "Place", name: r.name }));
}

const orgId = (site) => `${site.url.replace(/\/$/, "")}/#organization`;

/**
 * Organization structured data for the homepage: who we are, where we work, what we do and how to
 * reach us. `services` (titles) feed knowsAbout and the offer catalogue.
 */
export function organizationJsonLd(site, services = []) {
  const absolute = (value) => new URL(value, site.url).toString();
  const regions = areaServed(site);
  return {
    "@context": "https://schema.org",
    "@type": ["Organization", "ProfessionalService"],
    "@id": orgId(site),
    name: site.name,
    alternateName: [site.shortName, "Okyere Jay Technologies", "OJT"].filter(Boolean),
    url: site.url,
    logo: absolute("/brand/logo-mark.png"),
    image: absolute("/brand/og.png"),
    slogan: site.tagline,
    email: site.email,
    telephone: site.phone.display,
    description: site.description,
    address: {
      "@type": "PostalAddress",
      streetAddress: site.address.street,
      addressLocality: site.address.city,
      postalCode: site.address.postalCode,
      addressCountry: "GH",
    },
    areaServed: regions,
    knowsAbout: services.map((s) => s.title),
    ...(services.length
      ? {
          hasOfferCatalog: {
            "@type": "OfferCatalog",
            name: "Technology services",
            itemListElement: services.map((s) => ({
              "@type": "Offer",
              itemOffered: { "@type": "Service", name: s.title, description: s.summary, url: absolute(`/services/${s.slug}`) },
            })),
          },
        }
      : {}),
    contactPoint: [
      {
        "@type": "ContactPoint",
        contactType: "sales",
        email: site.email,
        telephone: site.phone.display,
        areaServed: regions.map((r) => r.name),
        availableLanguage: ["English"],
      },
    ],
    founder: { "@type": "Person", name: site.ceo.name, jobTitle: site.ceo.role },
    sameAs: socialLinks(site.socials).map((social) => social.url),
  };
}

/** WebSite structured data: the site's name for search results. */
export function websiteJsonLd(site) {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${site.url.replace(/\/$/, "")}/#website`,
    url: site.url,
    name: site.name,
    alternateName: site.shortName,
    inLanguage: "en",
    publisher: { "@id": orgId(site) },
  };
}

/** One service, offered worldwide by the organization. */
export function serviceJsonLd(service, site, path) {
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    name: service.title,
    serviceType: service.title,
    description: service.summary,
    url: new URL(path, site.url).toString(),
    provider: { "@id": orgId(site), "@type": "Organization", name: site.name, url: site.url },
    areaServed: areaServed(site),
  };
}

/** Breadcrumb trail: [{ name, path }, ...] from the homepage down. */
export function breadcrumbJsonLd(items, site) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({ "@type": "ListItem", position: i + 1, name: item.name, item: new URL(item.path, site.url).toString() })),
  };
}

const EMPLOYMENT = { "full-time": "FULL_TIME", "part-time": "PART_TIME", contract: "CONTRACTOR", contractor: "CONTRACTOR", internship: "INTERN", intern: "INTERN", temporary: "TEMPORARY", "national service": "INTERN" };

/** Plain text of a role's body blocks, for the JobPosting description. */
function blocksToHtml(blocks = []) {
  const esc = (t) => String(t ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  return blocks
    .map((b) => (b.type === "list" ? `<ul>${(b.items ?? []).map((i) => `<li>${esc(i)}</li>`).join("")}</ul>` : b.type === "h2" || b.type === "h3" ? `<h3>${esc(b.text)}</h3>` : `<p>${esc(b.text)}</p>`))
    .join("");
}

/**
 * Google Jobs structured data for a real (non-sample) role. Remote roles are marked TELECOMMUTE and
 * open to applicants in the regions we serve.
 */
export function jobPostingJsonLd(role, site, path) {
  const remote = /remote/i.test(`${role.location} ${role.type}`);
  const posted = role.postedAt ? new Date(role.postedAt) : null;
  return {
    "@context": "https://schema.org",
    "@type": "JobPosting",
    title: role.title,
    description: `<p>${String(role.summary ?? "").replace(/</g, "&lt;")}</p>${blocksToHtml(role.body)}`,
    datePosted: (posted && !Number.isNaN(posted.getTime()) ? posted : new Date()).toISOString().slice(0, 10),
    ...(role.closesAt ? { validThrough: new Date(role.closesAt).toISOString() } : {}),
    employmentType: EMPLOYMENT[String(role.type ?? "").toLowerCase()] ?? "FULL_TIME",
    hiringOrganization: { "@type": "Organization", name: site.name, sameAs: site.url, logo: new URL("/brand/logo-mark.png", site.url).toString() },
    url: new URL(path, site.url).toString(),
    directApply: true,
    ...(remote
      ? {
          jobLocationType: "TELECOMMUTE",
          applicantLocationRequirements: areaServed(site),
        }
      : {
          jobLocation: {
            "@type": "Place",
            address: { "@type": "PostalAddress", addressLocality: String(role.location ?? site.address.city).split(",")[0].trim(), addressCountry: "GH" },
          },
        }),
  };
}
