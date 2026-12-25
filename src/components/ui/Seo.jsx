import Head from "next/head";
import { site } from "@/data/site";

const absolute = (path) => new URL(path, site.url).toString();

/**
 * Page metadata: title, description, canonical URL, Open Graph and Twitter tags.
 * `title` is the page name; the company name is appended. Omit it on the homepage.
 */
export default function Seo({
  title,
  description = site.description,
  path = "/",
  image = "/brand/og.png",
  type = "website",
  noindex = false,
  jsonLd = null,
}) {
  const fullTitle = title ? `${title} | ${site.name}` : `${site.name} | ${site.tagline}`;
  const canonical = absolute(path.split(/[?#]/)[0]);
  const imageUrl = absolute(image);

  return (
    <Head>
      <title>{fullTitle}</title>
      <meta name="description" content={description} />
      <link rel="canonical" href={canonical} />
      {noindex && <meta name="robots" content="noindex, follow" />}

      <meta property="og:type" content={type} />
      <meta property="og:site_name" content={site.name} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:url" content={canonical} />
      <meta property="og:image" content={imageUrl} />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />
      <meta property="og:locale" content="en_US" />

      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={imageUrl} />

      {jsonLd && (
        <script
          type="application/ld+json"
          // JSON.stringify output is safe here: the data comes from our own files.
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
        />
      )}
    </Head>
  );
}

/** Organization structured data for the homepage. */
export function organizationJsonLd() {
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
  };
}
