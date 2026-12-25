import Button from "@/components/ui/Button";
import Seo, { organizationJsonLd } from "@/components/ui/Seo";
import { getContactCta } from "@/data/navigation";
import { site } from "@/data/site";

// Temporary homepage while the full homepage is built (Task 7).
export default function Home() {
  const cta = getContactCta();
  return (
    <>
      <Seo path="/" jsonLd={organizationJsonLd()} />
      <section className="ojt-temp-hero">
        <div className="ojt-container">
          <p className="ojt-eyebrow">Technology solutions and consulting</p>
          <h1>{site.tagline}</h1>
          <p>{site.message}</p>
          <div className="ojt-temp-hero__actions">
            <Button href={cta.href} size="lg">
              {cta.label}
            </Button>
            <Button href="/services" variant="secondary" size="lg">
              Explore our services
            </Button>
          </div>
        </div>
      </section>
    </>
  );
}
