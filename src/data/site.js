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
    "OKYERE JAY TECHNOLOGIES is a technology solutions and consulting company in Accra, Ghana. We design, build and integrate software, AI, cloud, cybersecurity and IoT systems for organizations of every size.",
  url: "https://okyerejayconsult.tech",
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
  // Add profile URLs here; the footer shows only entries with a URL.
  socials: [
    // { label: "LinkedIn", icon: "linkedin", url: "https://www.linkedin.com/company/..." },
  ],
};

export const mailto = (email, subject) =>
  `mailto:${email}${subject ? `?subject=${encodeURIComponent(subject)}` : ""}`;

export const addressLines = (facts) => [facts.address.street, `${facts.address.city}, ${facts.address.country}`];
