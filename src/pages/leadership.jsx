import Image from "next/image";
import TeamGrid, { initials } from "@/components/sections/TeamGrid";
import CTASection from "@/components/ui/CTASection";
import PageHero from "@/components/ui/PageHero";
import Reveal from "@/components/ui/Reveal";
import SectionHeading from "@/components/ui/SectionHeading";
import Seo from "@/components/ui/Seo";
import { useSiteData } from "@/components/layout/SiteData";
import { resolveLink } from "@/data/routes";
import { getTeam, pageProps } from "@/lib/content";

function Executive({ member }) {
  return (
    <Reveal className="ojt-executive">
      <div className="ojt-executive__photo">
        {member.photo ? (
          <Image
            src={member.photo.src}
            alt={member.photo.alt}
            width={member.photo.width}
            height={member.photo.height}
            sizes="(min-width: 1100px) 420px, 100vw"
          />
        ) : (
          <span className="ojt-member__initials" aria-hidden="true">
            {initials(member.name)}
          </span>
        )}
      </div>
      <div className="ojt-executive__copy">
        <p className="ojt-eyebrow">{member.role}</p>
        <h2 className="ojt-executive__name">{member.name}</h2>
        <p className="ojt-executive__bio">{member.bio}</p>
      </div>
    </Reveal>
  );
}

export default function Leadership({ team }) {
  const { site } = useSiteData();
  const [ceo, ...others] = team;
  const careers = resolveLink({ href: "/careers" });

  return (
    <>
      <Seo
        title="Leadership"
        path="/leadership"
        description={`The leadership team of ${site.name}, led by ${ceo.name}, ${ceo.role}.`}
      />
      <PageHero
        eyebrow="Company"
        title="Leadership"
        lead="The people who set our direction and lead our work with clients."
        crumbs={[{ label: "About us", href: "/about" }]}
        current="Leadership"
      />
      <section className="ojt-section" aria-label="Chief executive">
        <div className="ojt-container">
          <Executive member={ceo} />
        </div>
      </section>
      {others.length > 0 && (
        <section className="ojt-section ojt-section--surface" aria-labelledby="team-title">
          <div className="ojt-container">
            <SectionHeading
              id="team-title"
              eyebrow="Our team"
              title="Leadership team"
              lead="Profiles marked as placeholders will be replaced with our team members' details."
            />
            <TeamGrid members={others} />
          </div>
        </section>
      )}
      <CTASection
        eyebrow={careers ? "Join us" : "Start a conversation"}
        title={careers ? "Want to work with this team?" : "Want to work with this team? Let's talk."}
        text="We are always glad to hear from people who care about solving real problems with technology."
        action={careers ? { label: "See open roles", href: careers } : undefined}
      />
    </>
  );
}

export async function getStaticProps() {
  return pageProps({ team: await getTeam() });
}
