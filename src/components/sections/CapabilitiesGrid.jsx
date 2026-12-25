import Link from "next/link";
import Icon from "@/components/ui/Icon";
import Reveal from "@/components/ui/Reveal";
import SectionHeading from "@/components/ui/SectionHeading";
import { getContactCta } from "@/data/navigation";
import { serviceHref, services } from "@/data/services";

/** The seven practice areas as linked cards, plus a card for undecided visitors. */
export default function CapabilitiesGrid({
  id = "capabilities",
  eyebrow = "Capabilities",
  title = "Technology across the full spectrum",
  lead = "Seven practice areas that work as one team, so a single partner can take you from strategy and infrastructure to software, data and intelligent automation.",
}) {
  const cta = getContactCta();

  return (
    <section className="ojt-section ojt-capabilities" id={id} aria-labelledby={`${id}-title`}>
      <div className="ojt-container">
        <SectionHeading id={`${id}-title`} eyebrow={eyebrow} title={title} lead={lead} />
        <ul className="ojt-capabilities__grid">
          {services.map((service, index) => (
            <Reveal as="li" key={service.slug} delay={(index % 4) * 70}>
              <Link href={serviceHref(service.slug)} className="ojt-card ojt-capability">
                <span className="ojt-capability__icon">
                  <Icon name={service.icon} size={26} />
                </span>
                <h3 className="ojt-capability__title">{service.title}</h3>
                <p className="ojt-capability__text">{service.summary}</p>
                <span className="ojt-capability__more">
                  Learn more <Icon name="arrowRight" size={16} />
                </span>
              </Link>
            </Reveal>
          ))}
          <Reveal as="li" delay={210}>
            <a href={cta.href} className="ojt-card ojt-capability ojt-capability--cta">
              <h3 className="ojt-capability__title">Not sure where to start?</h3>
              <p className="ojt-capability__text">
                Describe the problem. We will recommend the approach and the practice areas that fit.
              </p>
              <span className="ojt-capability__more">
                {cta.label} <Icon name="arrowRight" size={16} />
              </span>
            </a>
          </Reveal>
        </ul>
      </div>
    </section>
  );
}
