import Image from "next/image";
import CapabilitiesGrid from "@/components/sections/CapabilitiesGrid";
import ProcessSection from "@/components/sections/ProcessSection";
import WhyUs from "@/components/sections/WhyUs";
import Badge from "@/components/ui/Badge";
import CTASection from "@/components/ui/CTASection";
import PageHero from "@/components/ui/PageHero";
import Reveal from "@/components/ui/Reveal";
import SectionHeading from "@/components/ui/SectionHeading";
import Seo from "@/components/ui/Seo";
import { approach, mission, technologies, vision } from "@/data/about";
import { image } from "@/data/images";
import { site } from "@/data/site";
import { initials, team } from "@/data/team";

function Overview() {
  const picture = image("/images/company/devops-loop.webp");
  return (
    <section className="ojt-section ojt-overview" aria-labelledby="overview-title">
      <div className="ojt-container ojt-overview__grid">
        <SectionHeading
          id="overview-title"
          eyebrow="Company overview"
          title="A technology partner from strategy to production"
        />
        <Reveal className="ojt-overview__copy">
          <p>
            {site.name} is a technology solutions and consulting company based in {site.address.city},{" "}
            {site.address.country}. We help organizations plan, build, integrate and run technology across the
            whole spectrum: software and AI, cloud and cybersecurity, connected devices and emerging technologies.
          </p>
          <p>
            Our clients range from startups building a first product to enterprises and public institutions
            modernizing critical systems. What they share is a need for a partner who understands the business
            problem and has the engineering depth to solve it properly.
          </p>
          <div className="ojt-overview__media">
            <Image src={picture.src} width={picture.width} height={picture.height} alt={picture.alt} sizes="(min-width: 1100px) 640px, 100vw" />
          </div>
        </Reveal>
      </div>
    </section>
  );
}

function MissionVision() {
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

function Approach() {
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

function Technologies() {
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

function Leadership() {
  return (
    <section className="ojt-section" id="team" aria-labelledby="team-title">
      <div className="ojt-container">
        <SectionHeading
          id="team-title"
          eyebrow="Leadership"
          title="The people behind the work"
          lead="Team profiles marked as placeholders will be replaced with our team members' details."
        />
        <ul className="ojt-team">
          {team.map((member, index) => {
            const photo = member.photo ? image(member.photo) : null;
            return (
              <Reveal as="li" key={`${member.name}-${index}`} className="ojt-member" delay={index * 80}>
                <div className="ojt-member__photo">
                  {photo ? (
                    <Image src={photo.src} width={photo.width} height={photo.height} alt={photo.alt} sizes="(min-width: 1100px) 300px, 50vw" />
                  ) : (
                    <span className="ojt-member__initials" aria-hidden="true">
                      {initials(member.name)}
                    </span>
                  )}
                  {member.placeholder && <Badge tone="placeholder" className="ojt-member__badge" />}
                </div>
                <h3 className="ojt-member__name">{member.name}</h3>
                <p className="ojt-member__role">{member.role}</p>
                {member.bio && <p className="ojt-member__bio">{member.bio}</p>}
              </Reveal>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

export default function About() {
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
        image={image("/images/company/data-center.webp")}
        current="About us"
      />
      <Overview />
      <MissionVision />
      <Approach />
      <WhyUs title="Why choose us" />
      <Technologies />
      <CapabilitiesGrid
        id="capabilities"
        eyebrow="What we do"
        title="Our practice areas"
        lead="Seven practice areas, delivered by one team."
      />
      <ProcessSection title="Our process" />
      <Leadership />
      <CTASection />
    </>
  );
}
