import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Button from "@/components/ui/Button";
import SectionHeading from "@/components/ui/SectionHeading";
import { image } from "@/data/images";
import { serviceBySlug, serviceHref, serviceImage } from "@/data/services";

const FEATURED = ["software-engineering", "ai-data", "cloud-devops", "cybersecurity"];

/**
 * Sticky list of featured services (pattern adapted from the template's Service1):
 * the left column stays in place while the panels scroll, and highlights the panel in view.
 */
export default function FeaturedServices() {
  const featured = FEATURED.map(serviceBySlug);
  const [active, setActive] = useState(featured[0].slug);
  const panels = useRef({});

  useEffect(() => {
    if (!("IntersectionObserver" in window)) return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((entry) => entry.isIntersecting);
        if (visible.length) setActive(visible[0].target.dataset.slug);
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    Object.values(panels.current).forEach((node) => node && observer.observe(node));
    return () => observer.disconnect();
  }, []);

  return (
    <section className="ojt-section ojt-featured" aria-labelledby="featured-title">
      <div className="ojt-container ojt-featured__grid">
        <div className="ojt-featured__aside">
          <SectionHeading
            id="featured-title"
            eyebrow="Featured services"
            title="Where most engagements begin"
            lead="These are the areas organizations most often ask us to lead. Each one connects to the others."
          />
          <nav aria-label="Featured services">
            <ol className="ojt-featured__nav">
              {featured.map((service, index) => (
                <li key={service.slug}>
                  <a
                    href={`#featured-${service.slug}`}
                    className={active === service.slug ? "is-active" : undefined}
                    aria-current={active === service.slug ? "true" : undefined}
                  >
                    <span className="ojt-featured__num">{String(index + 1).padStart(2, "0")}</span>
                    {service.title}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        </div>

        <div className="ojt-featured__panels">
          {featured.map((service) => {
            const picture = image(serviceImage(service.slug));
            return (
              <article
                key={service.slug}
                id={`featured-${service.slug}`}
                data-slug={service.slug}
                ref={(node) => {
                  panels.current[service.slug] = node;
                }}
                className="ojt-featured__panel"
                aria-labelledby={`featured-${service.slug}-title`}
              >
                <div className="ojt-featured__media">
                  <Image
                    src={picture.src}
                    width={picture.width}
                    height={picture.height}
                    alt={picture.alt}
                    sizes="(min-width: 1100px) 640px, 100vw"
                  />
                </div>
                <h3 id={`featured-${service.slug}-title`} className="ojt-featured__title">
                  {service.title}
                </h3>
                <p>{service.intro}</p>
                <ul className="ojt-chips">
                  {service.capabilities.map((capability) => (
                    <li key={capability}>{capability}</li>
                  ))}
                </ul>
                <Button href={serviceHref(service.slug)} variant="secondary">
                  Explore {service.shortTitle ?? service.title}
                </Button>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
