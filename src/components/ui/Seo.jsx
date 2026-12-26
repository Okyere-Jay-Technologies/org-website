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
  const fullTitle = title ? `${title} | ${site.name}` : `${site.name} | ${site.tagline}`;
  const summary = description ?? site.description;
  const canonical = absolute(path.split(/[?#]/)[0]);
  const imageUrl = absolute(image);
  const blocks = jsonLd ? (Array.isArray(jsonLd) ? jsonLd : [jsonLd]) : [];

  return (
    <Head>
      <title>{fullTitle}</title>
      <meta name="description" content={summary} />
      <link rel="canonical" href={canonical} />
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

/** Organization structured data for the homepage. */
export function organizationJsonLd(site) {
  const absolute = (value) => new URL(value, site.url).toString();
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: site.name,
    url: site.url,
    logo: absolute("/brand/logo-mark.png"),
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
    founder: { "@type": "Person", name: site.ceo.name, jobTitle: site.ceo.role },
    sameAs: socialLinks(site.socials).map((social) => social.url),
  };
}
