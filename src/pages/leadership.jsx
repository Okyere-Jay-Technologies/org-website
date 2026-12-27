import Image from "next/image";
import TeamGrid, { initials } from "@/components/sections/TeamGrid";
import { BookingModal } from "@/components/ui/Booking";
import Button from "@/components/ui/Button";
import Icon from "@/components/ui/Icon";
import CTASection from "@/components/ui/CTASection";
import PageHero from "@/components/ui/PageHero";
import Reveal from "@/components/ui/Reveal";
import SectionHeading from "@/components/ui/SectionHeading";
import Seo from "@/components/ui/Seo";
import SocialLinks from "@/components/ui/SocialLinks";
import { useSiteData } from "@/components/layout/SiteData";
import { resolveLink } from "@/data/routes";
import { getTeam, pageProps } from "@/lib/content";

function Executive({ member, booking }) {
  const firstName = member.name.split(/\s+/)[0];
  return (
    <Reveal className="ojt-executive">
      <div className="ojt-executive__photo">
        {member.photo ? (
          <Image
            src={member.photo.src}
            unoptimized={member.photo.unoptimized}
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
        <div className="ojt-executive__connect">
          <SocialLinks socials={member.socials} email={member.email} name={member.name} />
        </div>
        <div className="ojt-executive__actions">
          <BookingModal booking={booking} className="ojt-btn ojt-btn--primary ojt-btn--md">
            <Icon name="calendar" size={18} />
            <span>Book a call with {firstName}</span>
          </BookingModal>
          <Button href="/contact" variant="secondary">
            Send a message
          </Button>
        </div>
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
        lead="The people who set our direction, lead our work with clients and answer for the quality of what we deliver."
        crumbs={[{ label: "About us", href: "/about" }]}
        current="Leadership"
      />
      <section className="ojt-section" aria-label="Chief executive">
        <div className="ojt-container">
          <Executive member={ceo} booking={site.booking} />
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
