import Link from "next/link";
import ProcessSection from "@/components/sections/ProcessSection";
import CTASection from "@/components/ui/CTASection";
import Icon from "@/components/ui/Icon";
import PageHero from "@/components/ui/PageHero";
import Reveal from "@/components/ui/Reveal";
import SectionHeading from "@/components/ui/SectionHeading";
import Seo from "@/components/ui/Seo";
import { useSiteData } from "@/components/layout/SiteData";
import { serviceHref } from "@/data/navigation";
import { getIndustriesWithServices, getPage, pageProps } from "@/lib/content";

export default function IndustriesPage({ industries, process }) {
  const { site } = useSiteData();

  return (
    <>
      <Seo
        title="Industries"
        path="/industries"
        description={`The industries ${site.name} works with, and the services we bring to each of them.`}
      />
      <PageHero
        eyebrow="Industries"
        title="Industries we serve"
        lead="Every sector has its own rules, risks and pace. We adapt our approach to yours and bring the services that matter most to it."
      />

      <section className="ojt-section" aria-labelledby="industries-list-title">
        <div className="ojt-container">
          <SectionHeading
            id="industries-list-title"
            eyebrow="Sectors"
            title="Where we work"
            lead="For each sector, these are the services clients most often ask us for."
          />
          <ul className="ojt-sectors">
            {industries.map((industry, index) => (
              <Reveal as="li" key={industry.slug} id={industry.slug} className="ojt-card ojt-sector" delay={(index % 2) * 80}>
                <span className="ojt-capability__icon">
                  <Icon name={industry.icon} size={26} />
                </span>
                <h3 className="ojt-capability__title">{industry.title}</h3>
                <p className="ojt-capability__text">{industry.summary}</p>
                {industry.services.length > 0 && (
                  <>
                    <p className="ojt-sector__label" id={`${industry.slug}-services`}>
                      Services we bring
                    </p>
                    <ul className="ojt-sector__services" aria-labelledby={`${industry.slug}-services`}>
                      {industry.services.map((service) => (
                        <li key={service.slug}>
                          <Link href={serviceHref(service.slug)}>
                            {service.title}
                            <Icon name="arrowRight" size={14} />
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      <ProcessSection steps={process} id="industries-process" title="How we work in your sector" />

      <CTASection
        title="Don't see your industry?"
        text="We work across sectors. Tell us about your organization and what you want to achieve."
      />
    </>
  );
}

export async function getStaticProps() {
  const [industries, company] = await Promise.all([getIndustriesWithServices(), getPage("company")]);
  return pageProps({ industries, process: company.process });
}
