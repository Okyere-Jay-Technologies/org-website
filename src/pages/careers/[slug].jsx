import Badge from "@/components/ui/Badge";
import ApplyForm from "@/components/ui/ApplyForm";
import Blocks from "@/components/ui/Blocks";
import CTASection from "@/components/ui/CTASection";
import Icon from "@/components/ui/Icon";
import PageHero from "@/components/ui/PageHero";
import Reveal from "@/components/ui/Reveal";
import SectionHeading from "@/components/ui/SectionHeading";
import Seo, { breadcrumbJsonLd, jobPostingJsonLd } from "@/components/ui/Seo";
import { useSiteData } from "@/components/layout/SiteData";
import { getRoles, getRole, pageProps } from "@/lib/content";

export default function RolePage({ role }) {
  const { site } = useSiteData();
  const path = `/careers/${role.slug}`;
  return (
    <>
      <Seo
        title={role.sample ? `${role.title} (sample)` : role.title}
        path={`/careers/${role.slug}`}
        description={role.summary}
        image={`/api/og?eyebrow=${encodeURIComponent(role.dept || "Careers")}&title=${encodeURIComponent(role.title)}`}
        noindex={role.sample}
        jsonLd={
          role.sample
            ? null
            : [jobPostingJsonLd(role, site, path), breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: "Careers", path: "/careers" }, { name: role.title, path }], site)]
        }
      />
      <PageHero
        eyebrow={role.dept}
        title={role.title}
        lead={role.summary}
        crumbs={[{ label: "Careers", href: "/careers" }]}
      >
        <div className="ojt-role-meta-hero">
          <span><Icon name="location" size={16} /> {role.location}</span>
          <span><Icon name="clock" size={16} /> {role.type}</span>
        </div>
        {role.sample && (
          <p className="ojt-notice">
            <Badge tone="sample">Sample role</Badge> This is a sample role showing the kind of position we hire for. We will update this page when a confirmed vacancy is open.
          </p>
        )}
      </PageHero>

      <section className="ojt-section" aria-labelledby="role-desc-title">
        <div className="ojt-container ojt-article">
          <Blocks blocks={role.body} />
        </div>
      </section>

      <section className="ojt-section ojt-section--surface" aria-labelledby="apply-title">
        <div className="ojt-container ojt-apply">
          <SectionHeading id="apply-title" eyebrow="Apply" title="Apply for this role" lead="Fill in the form below. We will acknowledge your application and come back to you." />
          <div className="ojt-apply__form">
            <ApplyForm role={role.sample ? "" : role.title} />
          </div>
        </div>
      </section>

      {role.otherRoles.length > 0 && (
        <section className="ojt-section" aria-labelledby="other-roles-title">
          <div className="ojt-container">
            <SectionHeading id="other-roles-title" eyebrow="More roles" title="Other open positions" />
            <ul className="ojt-roles-grid">
              {role.otherRoles.map((other, i) => (
                <Reveal as="li" key={other.slug} delay={i * 80}>
                  <a href={`/careers/${other.slug}`} className="ojt-card ojt-role">
                    <p className="ojt-project__category">{other.dept}</p>
                    <h3 className="ojt-role__title">{other.title}</h3>
                    <p className="ojt-role__summary">{other.summary}</p>
                    <div className="ojt-role__details">
                      <span><Icon name="location" size={14} /> {other.location}</span>
                    </div>
                  </a>
                </Reveal>
              ))}
            </ul>
          </div>
        </section>
      )}

      <CTASection />
    </>
  );
}

export async function getStaticPaths() {
  const roles = await getRoles();
  return { paths: roles.map((r) => ({ params: { slug: r.slug } })), fallback: "blocking" }; // pages added in the admin after a deploy render on first visit
}

export async function getStaticProps({ params }) {
  const role = await getRole(params.slug);
  if (!role) return { notFound: true, revalidate: 60 }; // a slug created later is found within a minute
  return pageProps({ role });
}
