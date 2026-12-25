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
  phone: { display: "+233 591 518 686", href: "tel:+233591518686" },
  address: {
    street: "Lower Mccarthy Hills Avenue",
    city: "Accra",
    country: "Ghana",
    postalCode: "00233",
  },
  // From the earlier site on the main branch. Not yet confirmed by the company.
  hours: { days: "Monday to Friday", time: "07:00 AM to 06:30 PM", verified: false },
  ceo: { name: "John Okyere", role: "Chief Executive Officer" },
  // Add profile URLs here; the footer shows only entries with a URL.
  socials: [
    // { label: "LinkedIn", icon: "linkedin", url: "https://www.linkedin.com/company/..." },
  ],
};

export const mailto = (subject) =>
  `mailto:${site.email}${subject ? `?subject=${encodeURIComponent(subject)}` : ""}`;

export const addressLines = [site.address.street, `${site.address.city}, ${site.address.country}`];
