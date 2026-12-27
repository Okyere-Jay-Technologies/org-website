import Link from "next/link";
import ProcessSection from "@/components/sections/ProcessSection";
import CTASection from "@/components/ui/CTASection";
import Icon from "@/components/ui/Icon";
import PageHero from "@/components/ui/PageHero";
import Reveal from "@/components/ui/Reveal";
import SectionHeading from "@/components/ui/SectionHeading";
import Seo, { breadcrumbJsonLd, serviceJsonLd } from "@/components/ui/Seo";
import Button from "@/components/ui/Button";
import { useSiteData } from "@/components/layout/SiteData";
import { getContactCta, serviceHref } from "@/data/navigation";
import { getPage, getService, getServices, pageProps } from "@/lib/content";

/**
 * Service category page. Phase 3 shows the overview, capabilities and related services.
 * Phase 4 adds problems addressed, solutions, applications, benefits and an FAQ.
 */
/** Adds the regions we serve to a short summary, staying within what search results show. */
function regionalDescription(summary, site) {
  const tail = site.regions?.length ? " For clients across Africa, Europe, Latin America and the US." : "";
  return summary && summary.length + tail.length <= 165 ? `${summary}${tail}` : summary;
}

export default function ServicePage({ service, process }) {
  const { site } = useSiteData();
  const related = service.relatedServices;
  const cta = getContactCta(site);
  const ogImage = `/api/og?eyebrow=Service&title=${encodeURIComponent(service.title)}`;

  return (
    <>
      <Seo
        title={service.title}
        path={serviceHref(service.slug)}
        description={regionalDescription(service.summary, site)}
        image={ogImage}
        jsonLd={[
          serviceJsonLd(service, site, serviceHref(service.slug)),
          breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: "Services", path: "/services" }, { name: service.title, path: serviceHref(service.slug) }], site),
        ]}
      />
      <PageHero
        eyebrow="Service"
        title={service.title}
        lead={service.summary}
        crumbs={[{ label: "Services", href: "/services" }]}
        image={service.image}
      >
        <div className="ojt-page-hero__actions">
          <Button href={cta.href} size="lg">
            {cta.label}
          </Button>
        </div>
      </PageHero>

      <section className="ojt-section" aria-labelledby="overview-title">
        <div className="ojt-container ojt-service-overview">
          <SectionHeading id="overview-title" eyebrow="Overview" title={`What ${service.shortTitle ?? service.title} means for you`} />
          <Reveal className="ojt-service-overview__copy">
            <p>{service.intro}</p>
          </Reveal>
        </div>
      </section>

      <section className="ojt-section ojt-section--surface" aria-labelledby="capabilities-title">
        <div className="ojt-container">
          <SectionHeading
            id="capabilities-title"
            eyebrow="What we deliver"
            title="Capabilities"
            lead={`Every engagement is shaped to your goals. These are the areas our ${service.title} practice covers.`}
          />
          <ul className="ojt-capability-list">
            {service.capabilities.map((capability, index) => (
              <Reveal as="li" key={capability} delay={(index % 3) * 70}>
                <span className="ojt-capability-list__icon">
                  <Icon name="check" size={20} />
                </span>
                {capability}
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      <ProcessSection steps={process} id="service-process" title="How we deliver it" />

      <section className="ojt-section" aria-labelledby="related-title">
        <div className="ojt-container">
          <SectionHeading id="related-title" eyebrow="Related services" title="Often combined with" />
          <ul className="ojt-related">
            {related.map((item, index) => (
              <Reveal as="li" key={item.slug} delay={index * 80}>
                <Link href={serviceHref(item.slug)} className="ojt-card ojt-capability">
                  <span className="ojt-capability__icon">
                    <Icon name={item.icon} size={26} />
                  </span>
                  <h3 className="ojt-capability__title">{item.title}</h3>
                  <p className="ojt-capability__text">{item.summary}</p>
                  <span className="ojt-capability__more">
                    Learn more <Icon name="arrowRight" size={16} />
                  </span>
                </Link>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      <CTASection
        title={`Let's talk about ${service.shortTitle ?? service.title}`}
        text="Tell us what you want to achieve. We will come back with a clear recommendation and next steps."
      />
    </>
  );
}

export async function getStaticPaths() {
  const services = await getServices();
  return { paths: services.map((service) => ({ params: { slug: service.slug } })), fallback: "blocking" }; // pages added in the admin after a deploy render on first visit
}

export async function getStaticProps({ params }) {
  const [service, company] = await Promise.all([getService(params.slug), getPage("company")]);
  if (!service) return { notFound: true, revalidate: 60 }; // a slug created later is found within a minute
  return pageProps({ service, process: company.process });
}