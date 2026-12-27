import Image from "next/image";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Icon from "@/components/ui/Icon";
import PageHero from "@/components/ui/PageHero";
import PlaceholderTile from "@/components/ui/PlaceholderTile";
import Reveal from "@/components/ui/Reveal";
import SectionHeading from "@/components/ui/SectionHeading";
import Seo from "@/components/ui/Seo";
import { useSiteData } from "@/components/layout/SiteData";
import { resolveLink } from "@/data/routes";
import { mailto } from "@/data/site";
import { getPartners, pageProps } from "@/lib/content";

const PARTNERSHIP_TYPES = [
  {
    icon: "layers",
    title: "Technology partners",
    text: "Platform and software vendors whose products we design with, integrate and support.",
  },
  {
    icon: "handshake",
    title: "Delivery partners",
    text: "Firms we team with to deliver larger programs, combining our strengths for the client.",
  },
  {
    icon: "book",
    title: "Training partners",
    text: "Institutions and organizations we work with to design and run training and capacity building.",
  },
];

function LogoGrid({ items, id }) {
  return (
    <ul className="ojt-logo-grid" id={id}>
      {items.map((item) => (
        <Reveal as="li" key={item.id} className="ojt-logo-grid__item">
          {item.placeholder || !item.logo ? (
            <PlaceholderTile label={item.type === "client" ? "Client logo" : "Partner logo"} />
          ) : item.url ? (
            <a href={item.url} target="_blank" rel="noopener noreferrer" className="ojt-logo-grid__link" aria-label={`${item.name} (opens in a new tab)`}>
              <Image src={item.logo.src} unoptimized={item.logo.unoptimized} width={item.logo.width} height={item.logo.height} alt={item.name} sizes="200px" />
            </a>
          ) : (
            <Image src={item.logo.src} unoptimized={item.logo.unoptimized} width={item.logo.width} height={item.logo.height} alt={item.name} sizes="200px" />
          )}
        </Reveal>
      ))}
    </ul>
  );
}

export default function Partners({ partners, clients }) {
  const { site } = useSiteData();
  const contact = resolveLink({ href: "/contact?topic=partnership", interim: mailto(site.email, "Partnership enquiry") });
  const placeholders = [...partners, ...clients].some((item) => item.placeholder);

  return (
    <>
      <Seo title="Partners" path="/partners" description={`Technology partners and clients of ${site.name}.`} />
      <PageHero
        eyebrow="Company"
        title="Partners and clients"
        lead="We work alongside technology vendors, delivery firms and institutions to give our clients the right solution."
        crumbs={[{ label: "About us", href: "/about" }]}
        current="Partners"
      >
        {placeholders && (
          <p className="ojt-notice">
            <Badge tone="placeholder">Placeholder logos</Badge> Partner and client logos will appear here once they are
            approved for publication.
          </p>
        )}
      </PageHero>

      <section className="ojt-section" aria-labelledby="partner-types-title">
        <div className="ojt-container">
          <SectionHeading id="partner-types-title" eyebrow="How we partner" title="Ways we work together" />
          <ul className="ojt-partner-types">
            {PARTNERSHIP_TYPES.map((type, index) => (
              <Reveal as="li" key={type.title} className="ojt-card ojt-partner-type" delay={index * 80}>
                <span className="ojt-capability__icon">
                  <Icon name={type.icon} size={26} />
                </span>
                <h3 className="ojt-capability__title">{type.title}</h3>
                <p className="ojt-capability__text">{type.text}</p>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      <section className="ojt-section ojt-section--surface" aria-labelledby="partners-title">
        <div className="ojt-container">
          <SectionHeading id="partners-title" eyebrow="Partners" title="Technology and delivery partners" />
          <LogoGrid items={partners} id="partner-logos" />
        </div>
      </section>

      <section className="ojt-section" aria-labelledby="clients-title">
        <div className="ojt-container">
          <SectionHeading id="clients-title" eyebrow="Clients" title="Organizations we work with" />
          <LogoGrid items={clients} id="client-logos" />
        </div>
      </section>

      <section className="ojt-section ojt-section--surface" aria-labelledby="become-title">
        <div className="ojt-container ojt-become">
          <SectionHeading
            id="become-title"
            eyebrow="Become a partner"
            title="Let's build something together"
            lead="If your product, firm or institution could work well alongside ours, we would like to hear from you."
          />
          <Button href={contact} size="lg">
            Talk to us about partnering
          </Button>
        </div>
      </section>
    </>
  );
}

export async function getStaticProps() {
  const [partners, clients] = await Promise.all([getPartners("partner"), getPartners("client")]);
  return pageProps({ partners, clients });
}
