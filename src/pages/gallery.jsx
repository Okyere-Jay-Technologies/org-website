import { useCallback, useRef, useState } from "react";
import Image from "next/image";
import Badge from "@/components/ui/Badge";
import CTASection from "@/components/ui/CTASection";
import Lightbox from "@/components/ui/Lightbox";
import PageHero from "@/components/ui/PageHero";
import Seo from "@/components/ui/Seo";
import { useSiteData } from "@/components/layout/SiteData";
import { getGallery, pageProps } from "@/lib/content";

export default function Gallery({ items, categories }) {
  const { site } = useSiteData();
  const [filter, setFilter] = useState("All");
  const [open, setOpen] = useState(null);
  const openerRef = useRef(null);

  const visible = filter === "All" ? items : items.filter((item) => item.category === filter);
  const close = useCallback(() => setOpen(null), []);
  const navigate = useCallback((next) => setOpen(next), []);
  const hasPlaceholders = items.some((item) => item.placeholder);

  return (
    <>
      <Seo title="Gallery" path="/gallery" description={`Events, teams, projects and training at ${site.name}.`} />
      <PageHero
        eyebrow="Company"
        title="Gallery"
        lead="Moments from our events, our team at work, the projects we deliver and the training we run."
        crumbs={[{ label: "About us", href: "/about" }]}
        current="Gallery"
      >
        {hasPlaceholders && (
          <p className="ojt-notice">
            <Badge tone="placeholder">Placeholder images</Badge> Our photo gallery is being prepared. These images stand
            in until it is published.
          </p>
        )}
      </PageHero>

      <section className="ojt-section" aria-label="Photos">
        <div className="ojt-container">
          <div className="ojt-filters" role="group" aria-label="Filter photos by category">
            {["All", ...categories].map((category) => (
              <button
                key={category}
                type="button"
                className="ojt-filters__btn"
                aria-pressed={filter === category}
                onClick={() => setFilter(category)}
              >
                {category}
              </button>
            ))}
          </div>
          <p className="ojt-visually-hidden" aria-live="polite">
            {visible.length} photos shown
          </p>
          <ul className="ojt-gallery">
            {visible.map((item, index) => (
              <li key={item.id} className="ojt-gallery__item">
                <button
                  type="button"
                  className="ojt-gallery__button"
                  aria-label={`Open image: ${item.caption}`}
                  onClick={(event) => {
                    openerRef.current = event.currentTarget;
                    setOpen(index);
                  }}
                >
                  <Image
                    src={item.image.src}
                    unoptimized={item.image.unoptimized}
                    width={item.image.width}
                    height={item.image.height}
                    alt={item.image.alt}
                    sizes="(min-width: 1100px) 33vw, (min-width: 640px) 50vw, 100vw"
                  />
                  <span className="ojt-gallery__caption">
                    <span className="ojt-gallery__category">{item.category}</span>
                    {item.placeholder && <Badge tone="placeholder">Placeholder image</Badge>}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {open !== null && (
        <Lightbox items={visible} index={open} onClose={close} onNavigate={navigate} returnFocusTo={openerRef} />
      )}

      <CTASection />
    </>
  );
}

export async function getStaticProps() {
  const { items, categories } = await getGallery();
  return pageProps({ items, categories });
}
