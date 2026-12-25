import Image from "next/image";
import Button from "./Button";
import Icon from "./Icon";
import Reveal from "./Reveal";
import { image } from "@/data/images";
import { getContactCta } from "@/data/navigation";
import { site } from "@/data/site";

/** Closing call to action used at the end of pages. */
export default function CTASection({
  eyebrow = "Start a conversation",
  title = "Have a problem worth solving? Let's talk.",
  text = "Tell us what you are trying to achieve. We will help you find the right approach and the right technology.",
}) {
  const cta = getContactCta();
  const background = image("/images/backgrounds/cta.webp");

  return (
    <section className="ojt-cta" aria-labelledby="cta-title">
      <div className="ojt-container">
        <div className="ojt-cta__panel">
          <Image className="ojt-cta__bg" src={background.src} alt="" fill sizes="(min-width: 1360px) 1280px, 100vw" />
          <Reveal className="ojt-cta__content">
            <p className="ojt-eyebrow ojt-eyebrow--light">{eyebrow}</p>
            <h2 id="cta-title" className="ojt-cta__title">
              {title}
            </h2>
            <p className="ojt-cta__text">{text}</p>
            <div className="ojt-cta__actions">
              <Button href={cta.href} size="lg" className="ojt-btn--on-dark">
                {cta.label}
              </Button>
              <a className="ojt-cta__contact" href={`mailto:${site.email}`}>
                <Icon name="mail" size={18} /> {site.email}
              </a>
              <a className="ojt-cta__contact" href={site.phone.href}>
                <Icon name="phone" size={18} /> {site.phone.display}
              </a>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
