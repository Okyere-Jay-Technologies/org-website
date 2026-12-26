import Link from "next/link";
import CTASection from "@/components/ui/CTASection";
import Icon from "@/components/ui/Icon";
import PageHero from "@/components/ui/PageHero";
import Reveal from "@/components/ui/Reveal";
import SectionHeading from "@/components/ui/SectionHeading";
import Seo from "@/components/ui/Seo";
import { useSiteData } from "@/components/layout/SiteData";
import { faq } from "@/data/faq";
import { pageProps } from "@/lib/content";

/**
 * Accessible accordion, progressively enhanced.
 * Without JavaScript, `<details>` elements are open by default (they fall back to open in
 * browsers that do not support the element).  With JS, all start closed and the
 * state is managed with aria-expanded.
 *
 * We keep the implementation native (<details>/<summary>) for maximum accessibility
 * and zero dependencies.
 */
function Accordion({ item }) {
  return (
    <details className="ojt-faq__item">
      <summary className="ojt-faq__q">
        {item.q}
        <span className="ojt-faq__icon" aria-hidden="true">
          <Icon name="chevronDown" size={18} />
        </span>
      </summary>
      <div className="ojt-faq__a">
        <p>{item.a}</p>
        {item.link && (
          <Link href={item.link.href} className="ojt-faq__link">
            {item.link.label} <Icon name="arrowRight" size={14} />
          </Link>
        )}
      </div>
    </details>
  );
}

export default function FaqPage() {
  const { site } = useSiteData();

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faq.flatMap((group) =>
      group.items.map((item) => ({
        "@type": "Question",
        name: item.q,
        acceptedAnswer: { "@type": "Answer", text: item.a },
      })),
    ),
  };

  return (
    <>
      <Seo
        title="FAQ"
        path="/faq"
        description={`Frequently asked questions about working with ${site.name}.`}
        jsonLd={faqJsonLd}
      />
      <PageHero
        eyebrow="FAQ"
        title="Frequently asked questions"
        lead="Quick answers to the questions we hear most often. Can't find yours? Send us a message."
      />

      {faq.map((group) => (
        <section key={group.id} id={group.id} className="ojt-section" aria-labelledby={`${group.id}-title`}>
          <div className="ojt-container">
            <SectionHeading id={`${group.id}-title`} eyebrow="FAQ" title={group.title} />
            <Reveal className="ojt-faq__list">
              {group.items.map((item) => (
                <Accordion key={item.q} item={item} />
              ))}
            </Reveal>
          </div>
        </section>
      ))}

      <CTASection
        title="Still have a question?"
        text={`Write to us at ${site.email} or use the contact form.`}
        eyebrow="Get in touch"
      />
    </>
  );
}

export async function getStaticProps() {
  return pageProps();
}
