import Image from "next/image";
import CountUp from "@/components/ui/CountUp";
import { useSiteData } from "@/components/layout/SiteData";
import Button from "@/components/ui/Button";
import Icon from "@/components/ui/Icon";
import { getContactCta } from "@/data/navigation";

export default function Hero({ domains, image }) {
  const { site, services } = useSiteData();
  const cta = getContactCta(site);

  return (
    <section className="ojt-hero" aria-labelledby="hero-title">
      <div className="ojt-container ojt-hero__grid">
        <div className="ojt-hero__copy">
          <p className="ojt-eyebrow ojt-hero__eyebrow">{site.tagline}</p>
          <h1 id="hero-title" className="ojt-hero__title">
            Intelligent systems for <em>meaningful progress</em>
          </h1>
          <p className="ojt-hero__lead">{site.message}</p>
          <div className="ojt-hero__actions">
            <Button href={cta.href} size="lg">
              {cta.label}
            </Button>
            <Button href="/services" variant="secondary" size="lg">
              Explore our services
            </Button>
          </div>
          <p className="ojt-hero__meta">
            <Icon name="pin" size={18} /> Technology solutions and consulting from {site.address.city},{" "}
            {site.address.country}
          </p>
        </div>

        <div className="ojt-hero__visual">
          <div className="ojt-hero__frame">
            <Image
              src={image.src}
              width={image.width}
              height={image.height}
              alt={image.alt}
              priority
              sizes="(min-width: 1100px) 560px, (min-width: 768px) 70vw, 100vw"
            />
          </div>
          <div className="ojt-hero__card" aria-hidden="true">
            <span className="ojt-hero__card-label">Practice areas</span>
            <span className="ojt-hero__card-value">
              <CountUp value={services.length} duration={1200} />
            </span>
            <span className="ojt-hero__card-text">from software and AI to training and R&amp;D</span>
          </div>
        </div>
      </div>

      <div className="ojt-marquee" aria-label="Technology domains">
        <ul className="ojt-marquee__track">
          {[...domains, ...domains].map((domain, index) => (
            <li key={`${domain}-${index}`} aria-hidden={index >= domains.length ? "true" : undefined}>
              {domain}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
