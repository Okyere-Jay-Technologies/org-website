import Image from "next/image";
import Badge from "@/components/ui/Badge";
import Reveal from "@/components/ui/Reveal";
import SocialLinks from "@/components/ui/SocialLinks";

export const initials = (name) =>
  name
    .split(/\s+/)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

/** Team cards. Placeholder members always show the "Placeholder" badge. */
export default function TeamGrid({ members, showBio = true, headingLevel: Heading = "h3" }) {
  return (
    <ul className="ojt-team">
      {members.map((member, index) => (
        <Reveal as="li" key={`${member.name}-${index}`} className="ojt-member" delay={(index % 4) * 80}>
          <div className="ojt-member__photo">
            {member.photo ? (
              <Image
                src={member.photo.src}
                unoptimized={member.photo.unoptimized}
                width={member.photo.width}
                height={member.photo.height}
                alt={member.photo.alt}
                sizes="(min-width: 1100px) 300px, 50vw"
              />
            ) : (
              <span className="ojt-member__initials" aria-hidden="true">
                {initials(member.name)}
              </span>
            )}
            {member.placeholder && <Badge tone="placeholder" className="ojt-member__badge" />}
          </div>
          <Heading className="ojt-member__name">{member.name}</Heading>
          <p className="ojt-member__role">{member.role}</p>
          {showBio && member.bio && <p className="ojt-member__bio">{member.bio}</p>}
          {!member.placeholder && (
            <SocialLinks socials={member.socials} email={member.email} name={member.name} size="sm" className="ojt-member__socials" />
          )}
        </Reveal>
      ))}
    </ul>
  );
}
