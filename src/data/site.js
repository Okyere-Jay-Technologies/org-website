/**
 * Company facts. Only confirmed information belongs here.
 * Anything unconfirmed carries `verified: false` and is listed in the Phase 3 report.
 */
export const site = {
  name: "OKYERE JAY TECHNOLOGIES",
  shortName: "Okyere Jay",
  tagline: "Engineering the future",
  message:
    "We help businesses solve problems, build intelligent systems, and use technology to create meaningful progress.",
  description:
    "OKYERE JAY TECHNOLOGIES is a technology solutions and consulting company headquartered in Accra, Ghana, serving clients across Africa, Europe, Latin America and the United States. We design, build and integrate software, AI, cloud, cybersecurity and IoT systems.",
  // Homepage <title> (search results show about 60 characters).
  seoTitle: "OKYERE JAY TECHNOLOGIES | Software, AI & Cloud Engineering Worldwide",
  // Where we work. Shown on the homepage and footer and used in search-engine structured data.
  regions: [
    { name: "Africa", schemaType: "Continent", note: "Headquartered in Accra, Ghana. On-site and remote delivery across the continent." },
    { name: "Europe", schemaType: "Continent", note: "Remote delivery from GMT, the same hours as London, Lisbon and Dublin and one hour behind central Europe." },
    { name: "Latin America", schemaType: "Place", note: "Remote delivery with morning-to-afternoon overlap with Brazil, Mexico, Colombia and the rest of the region." },
    { name: "United States", schemaType: "Country", note: "Remote delivery with daily overlap across US time zones, from the East Coast to the West Coast." },
  ],
  url: "https://www.okyerejayconsult.tech", // the live host; the bare domain redirects here
  email: "hello@okyerejayconsult.tech",
  careersEmail: "jobs@okyerejayconsult.tech",
  phone: { display: "+233 591 518 686", href: "tel:+233591518686" },
  // Click-to-chat number in international format without + (wa.me/<number>).
  whatsapp: "233591518686",
  address: {
    street: "Lower Mccarthy Hills Avenue",
    city: "Accra",
    country: "Ghana",
    postalCode: "00233",
  },
  // From the earlier site on the main branch. Not yet confirmed by the company.
  hours: { days: "Monday to Friday", time: "07:00 AM to 06:30 PM", verified: false },
  ceo: { name: "John Okyere", role: "Chief Executive Officer" },
  // Legal identifiers shown in the Privacy Policy and Terms ONLY when filled in. Never guess these.
  legal: {
    // Registrar-General's Department company registration number, e.g. "CS000000000".
    companyRegistration: "",
    // Data Protection Commission (Ghana) controller registration number, once registered.
    dataProtectionRegistration: "",
    // Address for privacy requests; falls back to site.email.
    privacyEmail: "",
  },
  // Show example impact figures (each badged "Placeholder figure"). Turn off to hide them.
  showPlaceholderFigures: true,
  // Days to keep job applications and CVs before automatic deletion (Phase 5).
  retentionDays: 180,
  // Company social profiles (https URLs). Empty entries are hidden. Editable in Admin > Company profile.
  socials: {
    linkedin: "https://www.linkedin.com/company/okyere-jay-technologies",
    x: "",
    facebook: "https://www.facebook.com/okyerejaytechnologies",
    instagram: "https://www.instagram.com/okyerejaytechnologies/",
    youtube: "",
    tiktok: "",
    github: "",
  },
  // Online booking through Cal.com (https://cal.com/<calLink>). Editable in Admin > Company profile.
  booking: {
    enabled: true,
    calLink: "johnokyere/15m",
    title: "Book a free 15-minute call",
    text: "Pick a time that suits you. You will get a calendar invite and a video link by email straight away.",
  },
};

/**
 * Social profiles that have a valid https URL, in display order.
 * Accepts the object form ({ linkedin: url }) and the older array form ([{ icon, label, url }]).
 */
export const SOCIAL_ORDER = ["linkedin", "x", "facebook", "instagram", "youtube", "tiktok", "github", "website"];
export const SOCIAL_LABELS = {
  linkedin: "LinkedIn",
  x: "X (Twitter)",
  facebook: "Facebook",
  instagram: "Instagram",
  youtube: "YouTube",
  tiktok: "TikTok",
  github: "GitHub",
  website: "Website",
};

export function socialLinks(socials) {
  if (!socials) return [];
  const entries = Array.isArray(socials)
    ? socials.map((s) => [s.icon, s.url])
    : SOCIAL_ORDER.map((key) => [key, socials[key]]);
  return entries
    .filter(([key, url]) => SOCIAL_LABELS[key] && typeof url === "string" && /^https:\/\/[^\s"'<>]+$/i.test(url.trim()))
    .map(([key, url]) => ({ key, label: SOCIAL_LABELS[key], url: url.trim() }));
}

export const mailto = (email, subject) =>
  `mailto:${email}${subject ? `?subject=${encodeURIComponent(subject)}` : ""}`;

export const addressLines = (facts) => [facts.address.street, `${facts.address.city}, ${facts.address.country}`];
