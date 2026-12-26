import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import CTASection from "@/components/ui/CTASection";
import Icon from "@/components/ui/Icon";
import PageHero from "@/components/ui/PageHero";
import Reveal from "@/components/ui/Reveal";
import SectionHeading from "@/components/ui/SectionHeading";
import Seo from "@/components/ui/Seo";
import { useSiteData } from "@/components/layout/SiteData";
import { getRoles, pageProps } from "@/lib/content";

function RoleCard({ role }) {
  return (
    <Reveal as="article" className="ojt-card ojt-role" aria-labelledby={`role-${role.slug}`}>
      <div className="ojt-role__meta">
        <span className="ojt-project__category">{role.dept}</span>
        {role.sample && <Badge tone="sample">Sample role</Badge>}
      </div>
      <h3 id={`role-${role.slug}`} className="ojt-role__title">{role.title}</h3>
      <p className="ojt-role__summary">{role.summary}</p>
      <div className="ojt-role__details">
        <span><Icon name="location" size={14} /> {role.location}</span>
        <span><Icon name="clock" size={14} /> {role.type}</span>
      </div>
      <div className="ojt-role__action">
        <Button href={`/careers/${role.slug}`} variant="secondary" size="sm">View role</Button>
      </div>
    </Reveal>
  );
}

export default function CareersPage({ roles }) {
  const { site } = useSiteData();
  const samples = roles.some((r) => r.sample);

  return (
    <>
      <Seo title="Careers" path="/careers" description={`Open roles at ${site.name}. Join us and help build technology that matters.`} />
      <PageHero eyebrow="Careers" title="Join us" lead="We are building a team of curious, careful engineers and consultants. If that sounds like you, we would like to hear from you.">
        {samples && (
          <p className="ojt-notice">
            <Badge tone="sample">Sample roles</Badge> These show the kind of positions we typically hire for. We will update this page when confirmed vacancies are open.
          </p>
        )}
      </PageHero>

      <section className="ojt-section" aria-labelledby="open-roles-title">
        <div className="ojt-container">
          <SectionHeading id="open-roles-title" eyebrow="Roles" title="Open positions" />
          {roles.length > 0 ? (
            <ul className="ojt-roles-grid">
              {roles.map((role) => <li key={role.slug}><RoleCard role={role} /></li>)}
            </ul>
          ) : (
            <p className="ojt-empty">No open roles right now. Check back soon.</p>
          )}
        </div>
      </section>

      <section className="ojt-section ojt-section--surface" aria-labelledby="why-work-title">
        <div className="ojt-container">
          <SectionHeading id="why-work-title" eyebrow="Why join us" title="What we offer" lead="We are a small, focused team. You will work on real problems with real clients, with room to grow." />
          <ul className="ojt-offer-grid">
            {[
              { icon: "layers", title: "Broad technical scope", text: "Work across software, data, cloud, security and IoT rather than a single narrow stack." },
              { icon: "target", title: "Client-facing work", text: "You will understand problems at the source and see the impact of what you build." },
              { icon: "graduation", title: "Learning and development", text: "Training and capacity building are part of our business, so they are part of how we grow too." },
              { icon: "shield", title: "Responsible practice", text: "We build things that are secure, well-documented and built to last. Quality matters here." },
            ].map((item, i) => (
              <Reveal as="li" key={item.title} className="ojt-card ojt-capability" delay={i * 80}>
                <span className="ojt-capability__icon"><Icon name={item.icon} size={26} /></span>
                <h3 className="ojt-capability__title">{item.title}</h3>
                <p className="ojt-capability__text">{item.text}</p>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      <CTASection
        eyebrow="General application"
        title="Don't see the right role?"
        text={`Send a general application to ${site.careersEmail}. Tell us what you do and what you are looking for.`}
        action={{ label: "Send a general application", href: `mailto:${site.careersEmail}?subject=General application` }}
      />
    </>
  );
}

export async function getStaticProps() {
  return pageProps({ roles: await getRoles() });
}
