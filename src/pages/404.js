import Link from "next/link";
import { useSiteData } from "@/components/layout/SiteData";
import Button from "@/components/ui/Button";
import Icon from "@/components/ui/Icon";
import Seo from "@/components/ui/Seo";
import { serviceHref } from "@/data/navigation";
import { pageProps } from "@/lib/content";

export default function NotFound() {
  const { services } = useSiteData();
  return (
    <>
      <Seo title="Page not found" path="/404" noindex />
      <section className="ojt-not-found" aria-labelledby="not-found-title">
        <div className="ojt-container">
          <p className="ojt-eyebrow">Error 404</p>
          <h1 id="not-found-title" className="ojt-not-found__title">
            This page could not be found
          </h1>
          <p className="ojt-not-found__lead">
            The page may have moved, or the address may be mistyped. These links will help you find your way.
          </p>
          <div className="ojt-not-found__actions">
            <Button href="/" size="lg">
              Back to home
            </Button>
            <Button href="/services" variant="secondary" size="lg">
              Our services
            </Button>
          </div>
          <ul className="ojt-not-found__links">
            {services.map((service) => (
              <li key={service.slug}>
                <Link href={serviceHref(service.slug)}>
                  <Icon name={service.icon} size={20} />
                  {service.title}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}

export async function getStaticProps() {
  // Error pages are built once; no time-based refresh.
  const { props } = await pageProps();
  return { props };
}
