import Badge from "@/components/ui/Badge";
import CTASection from "@/components/ui/CTASection";
import Icon from "@/components/ui/Icon";
import PageHero from "@/components/ui/PageHero";
import Reveal from "@/components/ui/Reveal";
import Stat from "@/components/ui/Stat";
import Seo from "@/components/ui/Seo";
import { useSiteData } from "@/components/layout/SiteData";
import { getPage, pageProps } from "@/lib/content";

export default function Impact({ impact }) {
  const { site } = useSiteData();
  return (
    <>
      <Seo
        title="Impact"
        path="/impact"
        description={`How ${site.name} contributes to communities, skills and sustainability.`}
      />
      <PageHero eyebrow="Company" title="Our impact" lead={impact.intro} crumbs={[{ label: "About us", href: "/about" }]} current="Impact" />

      {impact.sections.map((section, index) => (
        <section
          key={section.key}
          id={section.key}
          className={`ojt-section${index % 2 ? " ojt-section--surface" : ""}`}
          aria-labelledby={`${section.key}-title`}
        >
          <div className="ojt-container ojt-impact">
            <Reveal className="ojt-impact__copy">
              <span className="ojt-impact__icon">
                <Icon name={section.icon} size={26} />
              </span>
              <h2 id={`${section.key}-title`} className="ojt-impact__title">
                {section.title}
              </h2>
              {section.placeholder && <Badge tone="placeholder">To be supplied</Badge>}
              <p className="ojt-impact__text">{section.text}</p>
            </Reveal>
            <Reveal className="ojt-impact__stats" delay={120}>
              {section.stats.map((stat) => (
                <Stat
                  key={stat.label}
                  value={stat.value}
                  label={stat.label}
                  placeholder={stat.placeholder}
                  showPlaceholders={site.showPlaceholderFigures}
                />
              ))}
            </Reveal>
          </div>
        </section>
      ))}

      <CTASection
        eyebrow="Work with us"
        title="Partner with us on programs that create progress"
        text="We work with institutions, companies and community groups on training and technology programs."
      />
    </>
  );
}

export async function getStaticProps() {
  return pageProps({ impact: await getPage("impact") });
}
