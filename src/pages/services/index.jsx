import Image from "next/image";
import ProcessSection from "@/components/sections/ProcessSection";
import Button from "@/components/ui/Button";
import CTASection from "@/components/ui/CTASection";
import Icon from "@/components/ui/Icon";
import PageHero from "@/components/ui/PageHero";
import Reveal from "@/components/ui/Reveal";
import Seo from "@/components/ui/Seo";
import { image } from "@/data/images";
import { serviceHref, serviceImage, services } from "@/data/services";
import { site } from "@/data/site";

export default function Services() {
  return (
    <>
      <Seo
        title="Services"
        path="/services"
        description={`Software engineering, AI and data, cloud and DevOps, cybersecurity, IoT, consulting and emerging technology services from ${site.name}.`}
      />
      <PageHero
        eyebrow="Our services"
        title="Technology services for every stage of your journey"
        lead="Seven practice areas, one team. Start with the problem you need to solve and we will bring the right mix of strategy, engineering and security."
        current="Services"
      >
        <nav aria-label="Service categories" className="ojt-service-jump">
          <ul>
            {services.map((service) => (
              <li key={service.slug}>
                <a href={`#${service.slug}`}>{service.shortTitle ?? service.title}</a>
              </li>
            ))}
          </ul>
        </nav>
      </PageHero>

      <section className="ojt-section ojt-service-list" aria-label="Service categories">
        <div className="ojt-container">
          {services.map((service, index) => {
            const picture = image(serviceImage(service.slug));
            return (
              <article
                key={service.slug}
                id={service.slug}
                className={`ojt-service-row${index % 2 ? " is-reversed" : ""}`}
                aria-labelledby={`${service.slug}-title`}
              >
                <Reveal className="ojt-service-row__media">
                  <Image
                    src={picture.src}
                    width={picture.width}
                    height={picture.height}
                    alt={picture.alt}
                    sizes="(min-width: 1100px) 560px, 100vw"
                  />
                </Reveal>
                <Reveal className="ojt-service-row__copy" delay={100}>
                  <span className="ojt-service-row__icon">
                    <Icon name={service.icon} size={26} />
                  </span>
                  <p className="ojt-service-row__num">{String(index + 1).padStart(2, "0")}</p>
                  <h2 id={`${service.slug}-title`} className="ojt-service-row__title">
                    {service.title}
                  </h2>
                  <p className="ojt-service-row__summary">{service.summary}</p>
                  <p>{service.intro}</p>
                  <ul className="ojt-checklist">
                    {service.capabilities.map((capability) => (
                      <li key={capability}>
                        <Icon name="check" size={18} />
                        {capability}
                      </li>
                    ))}
                  </ul>
                  <Button href={serviceHref(service.slug)} variant="secondary">
                    Explore {service.shortTitle ?? service.title}
                  </Button>
                </Reveal>
              </article>
            );
          })}
        </div>
      </section>

      <ProcessSection />
      <CTASection title="Not sure which service you need?" text="Tell us about the challenge. We will recommend the right combination of services and a clear way to start." />
    </>
  );
}
