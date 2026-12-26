import Image from "next/image";
import CapabilitiesGrid from "@/components/sections/CapabilitiesGrid";
import ProcessSection from "@/components/sections/ProcessSection";
import TeamGrid from "@/components/sections/TeamGrid";
import WhyUs from "@/components/sections/WhyUs";
import Button from "@/components/ui/Button";
import CTASection from "@/components/ui/CTASection";
import PageHero from "@/components/ui/PageHero";
import Reveal from "@/components/ui/Reveal";
import SectionHeading from "@/components/ui/SectionHeading";
import Seo from "@/components/ui/Seo";
import { useSiteData } from "@/components/layout/SiteData";
import { getPage, getServices, getTeam, pageProps } from "@/lib/content";

function Overview({ about }) {
  const picture = about.images.overview;
  return (
    <section className="ojt-section ojt-overview" aria-labelledby="overview-title">
      <div className="ojt-container ojt-overview__grid">
        <SectionHeading id="overview-title" eyebrow="Company overview" title={about.overviewTitle} />
        <Reveal className="ojt-overview__copy">
          {about.overview.map((paragraph) => (
            <p key={paragraph.slice(0, 32)}>{paragraph}</p>
          ))}
          <div className="ojt-overview__media">
            <Image src={picture.src} width={picture.width} height={picture.height} alt={picture.alt} sizes="(min-width: 1100px) 640px, 100vw" />
          </div>
        </Reveal>
      </div>
    </section>
  );
}

function MissionVision({ mission, vision }) {
  return (
    <section className="ojt-section ojt-section--surface" aria-labelledby="mission-title">
      <div className="ojt-container">
        <h2 id="mission-title" className="ojt-visually-hidden">
          Mission and vision
        </h2>
        <div className="ojt-mission">
          <Reveal className="ojt-mission__item">
            <p className="ojt-eyebrow">Our mission</p>
            <p className="ojt-mission__text">{mission}</p>
          </Reveal>
          <Reveal className="ojt-mission__item" delay={120}>
            <p className="ojt-eyebrow">Our vision</p>
            <p className="ojt-mission__text">{vision}</p>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

function Approach({ approach }) {
  return (
    <section className="ojt-section" aria-labelledby="approach-title">
      <div className="ojt-container">
        <SectionHeading
          id="approach-title"
          eyebrow="Our approach"
          title="How we think about technology"
          lead="Four principles guide every engagement, whatever its size."
        />
        <ol className="ojt-approach">
          {approach.map((item, index) => (
            <Reveal as="li" key={item.title} className="ojt-approach__item" delay={index * 80}>
              <span className="ojt-approach__num" aria-hidden="true">
                {String(index + 1).padStart(2, "0")}
              </span>
              <h3 className="ojt-approach__title">{item.title}</h3>
              <p>{item.text}</p>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  );
}

function Technologies({ technologies }) {
  return (
    <section className="ojt-section ojt-section--surface" aria-labelledby="tech-title">
      <div className="ojt-container">
        <SectionHeading
          id="tech-title"
          eyebrow="Technology capabilities"
          title="Technologies we work with"
          lead="We choose tools for the problem. These are some of the platforms our engineers use every day."
        />
        <ul className="ojt-tech">
          {technologies.map((tech) => (
            <li key={tech.name} className="ojt-tech__item">
              <span className="ojt-tech__logo">
                {/* Plain img: small SVGs need no optimization. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={tech.logo} alt="" width="56" height="56" loading="lazy" />
              </span>
              <span className="ojt-tech__name">{tech.name}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function LeadershipTeaser({ team }) {
  return (
    <section className="ojt-section" id="team" aria-labelledby="team-title">
      <div className="ojt-container">
        <SectionHeading
          id="team-title"
          eyebrow="Leadership"
          title="The people behind the work"
          lead="Team profiles marked as placeholders will be replaced with our team members' details."
        />
        <TeamGrid members={team.slice(0, 4)} showBio={false} />
        <div className="ojt-section__more">
          <Button href="/leadership" variant="secondary">
            Meet the leadership team
          </Button>
        </div>
      </div>
    </section>
  );
}

export default function About({ about, company, services, team }) {
  const { site } = useSiteData();
  return (
    <>
      <Seo
        title="About us"
        path="/about"
        description={`${site.name} is a technology solutions and consulting company in Accra, Ghana. Learn about our mission, approach, capabilities and leadership.`}
      />
      <PageHero
        eyebrow="About us"
        title="We help organizations turn technology into progress"
        lead={site.message}
        image={about.images.hero}
        current="About us"
      />
      <Overview about={about} />
      <MissionVision mission={about.mission} vision={about.vision} />
      <Approach approach={about.approach} />
      <WhyUs title="Why choose us" reasons={company.reasons} image={company.images.whyUs} />
      <Technologies technologies={about.technologies} />
      <CapabilitiesGrid
        services={services}
        id="capabilities"
        eyebrow="What we do"
        title="Our practice areas"
        lead="Our practice areas are delivered by one team."
      />
      <ProcessSection steps={company.process} title="Our process" />
      <LeadershipTeaser team={team} />
      <CTASection />
    </>
  );
}

export async function getStaticProps() {
  const [about, company, services, team] = await Promise.all([getPage("about"), getPage("company"), getServices(), getTeam()]);
  return pageProps({ about, company, services, team });
}
