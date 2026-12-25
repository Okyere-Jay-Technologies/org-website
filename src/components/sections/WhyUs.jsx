import Image from "next/image";
import Icon from "@/components/ui/Icon";
import Reveal from "@/components/ui/Reveal";
import SectionHeading from "@/components/ui/SectionHeading";
import { reasons } from "@/data/company";
import { image } from "@/data/images";

export default function WhyUs({ title = "Why organizations work with us" }) {
  const picture = image("/images/company/office.webp");

  return (
    <section className="ojt-section ojt-why" id="why-us" aria-labelledby="why-title">
      <div className="ojt-container ojt-why__grid">
        <div className="ojt-why__intro">
          <SectionHeading
            id="why-title"
            eyebrow="Why choose us"
            title={title}
            lead="Technology projects succeed when strategy, engineering and security move together. That is how we work."
          />
          <Reveal className="ojt-why__media">
            <Image src={picture.src} width={picture.width} height={picture.height} alt={picture.alt} sizes="(min-width: 1100px) 480px, 100vw" />
          </Reveal>
        </div>
        <ul className="ojt-why__list">
          {reasons.map((reason, index) => (
            <Reveal as="li" key={reason.title} className="ojt-why__item" delay={index * 80}>
              <span className="ojt-why__icon">
                <Icon name={reason.icon} size={24} />
              </span>
              <div>
                <h3 className="ojt-why__title">{reason.title}</h3>
                <p>{reason.text}</p>
              </div>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}
