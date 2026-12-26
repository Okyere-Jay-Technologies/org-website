import ContactForm from "@/components/ui/ContactForm";
import Icon from "@/components/ui/Icon";
import PageHero from "@/components/ui/PageHero";
import Reveal from "@/components/ui/Reveal";
import Seo from "@/components/ui/Seo";
import { useSiteData } from "@/components/layout/SiteData";
import { addressLines } from "@/data/site";
import { pageProps } from "@/lib/content";

function ContactDetail({ icon, label, children }) {
  return (
    <div className="ojt-contact-detail">
      <span className="ojt-contact-detail__icon">
        <Icon name={icon} size={20} />
      </span>
      <div>
        <p className="ojt-contact-detail__label">{label}</p>
        {children}
      </div>
    </div>
  );
}

export default function ContactPage() {
  const { site } = useSiteData();
  const lines = addressLines(site);

  return (
    <>
      <Seo title="Contact" path="/contact" description={`Get in touch with ${site.name}. Send us a message or find our address and contact details.`} />
      <PageHero eyebrow="Contact" title="Get in touch" lead="Tell us about your project or ask us anything. We will come back to you soon." />

      <section className="ojt-section" aria-label="Contact">
        <div className="ojt-container ojt-contact">
          <Reveal className="ojt-contact__details">
            <ContactDetail icon="mail" label="Email">
              <a href={`mailto:${site.email}`}>{site.email}</a>
            </ContactDetail>
            <ContactDetail icon="phone" label="Phone">
              <a href={site.phone.href}>{site.phone.display}</a>
            </ContactDetail>
            <ContactDetail icon="location" label="Address">
              {lines.map((line) => (
                <p key={line}>{line}</p>
              ))}
            </ContactDetail>
          </Reveal>

          <div className="ojt-contact__form">
            <ContactForm />
          </div>
        </div>
      </section>
    </>
  );
}

export async function getStaticProps() {
  return pageProps();
}
