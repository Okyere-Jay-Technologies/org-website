/**
 * Leadership and team.
 * Only John Okyere (CEO) is confirmed. Every other entry is a PLACEHOLDER (template mockup,
 * `placeholder: true`) until the company supplies real names, roles and photos.
 * Placeholders are shown with a visible "Placeholder" badge.
 */
export const team = [
  {
    name: "John Okyere",
    role: "Chief Executive Officer",
    bio: "John leads OKYERE JAY TECHNOLOGIES and sets its direction across consulting, engineering and research.",
    photo: null, // Add a real portrait, e.g. "/images/team/john-okyere.webp".
    email: "", // Public work email, e.g. "john@okyerejayconsult.tech" once the Zoho mailbox exists.
    // Public profiles from johnokyere.xyz. Editable in Admin > Team.
    socials: {
      linkedin: "https://www.linkedin.com/in/johnokyere/",
      x: "https://x.com/0xmhiskall",
      github: "https://github.com/mhiskall282",
      website: "https://johnokyere.xyz",
    },
  },
  {
    name: "Team member",
    role: "Lead Cloud Architect",
    bio: "Profile to be supplied.",
    photo: "/images/team/placeholder-1.webp",
    placeholder: true,
  },
  {
    name: "Team member",
    role: "Head of Cybersecurity",
    bio: "Profile to be supplied.",
    photo: "/images/team/placeholder-2.webp",
    placeholder: true,
  },
  {
    name: "Team member",
    role: "VP of Engineering",
    bio: "Profile to be supplied.",
    photo: "/images/team/placeholder-3.webp",
    placeholder: true,
  },
];

export const initials = (name) =>
  name
    .split(/\s+/)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
