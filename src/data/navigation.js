import { resolveLink } from "./routes.js";
import { mailto } from "./site.js";

/**
 * Main navigation.
 * - `href` is the final page; `interim` is used until that page is live (see routes.js).
 * - `menu: "services"` renders the services mega menu; `children` renders a dropdown.
 * - Links that are neither live nor have an interim target are hidden, and a dropdown
 *   whose children are all hidden is hidden too.
 */
export const MAIN_NAV = [
  { label: "Services", href: "/services", menu: "services" },
  { label: "Industries", href: "/industries", interim: "/#industries" },
  { label: "Projects", href: "/projects", interim: "/#projects" },
  {
    label: "Company",
    href: "/about",
    children: [
      { label: "About us", href: "/about", description: "Who we are, our mission and how we work" },
      { label: "Leadership", href: "/leadership", interim: "/about#team", description: "The people who lead the company" },
      { label: "Impact", href: "/impact", description: "Community, training and sustainability" },
      { label: "Partners", href: "/partners", description: "Technology partners and clients" },
      { label: "Gallery", href: "/gallery", description: "Events, teams and projects in pictures" },
      { label: "Careers", href: "/careers", description: "Open roles and life at the company" },
    ],
  },
  { label: "Blog", href: "/blog" },
  { label: "Contact", href: "/contact" },
];

/** Footer link groups (the Services column is built from the service list). */
export const FOOTER_NAV = {
  company: [
    { label: "About us", href: "/about" },
    { label: "Leadership", href: "/leadership", interim: "/about#team" },
    { label: "Impact", href: "/impact" },
    { label: "Partners", href: "/partners" },
    { label: "Gallery", href: "/gallery" },
    { label: "Careers", href: "/careers" },
  ],
  resources: [
    { label: "Industries", href: "/industries", interim: "/#industries" },
    { label: "Projects", href: "/projects", interim: "/#projects" },
    { label: "Blog", href: "/blog" },
    { label: "FAQ", href: "/faq" },
    { label: "Book a call", href: "/book" },
    { label: "Contact", href: "/contact" },
  ],
  legal: [
    { label: "Privacy Policy", href: "/privacy" },
    { label: "Terms of Use", href: "/terms" },
  ],
};

/** Resolves a list of links, dropping the ones with nowhere to go. */
export const liveLinks = (links) =>
  links.map((link) => ({ ...link, href: resolveLink(link) })).filter((link) => link.href);

export function getMainNav() {
  return MAIN_NAV.map((item) => {
    if (item.children) {
      const children = liveLinks(item.children);
      return children.length ? { ...item, href: children[0].href, children } : null;
    }
    const href = resolveLink(item);
    return href ? { ...item, href } : null;
  }).filter(Boolean);
}

export function getFooterNav() {
  return Object.fromEntries(Object.entries(FOOTER_NAV).map(([key, links]) => [key, liveLinks(links)]));
}

/** Primary call to action: the contact page once it exists, email until then. */
export function getContactCta(site) {
  return {
    label: "Start a project",
    href: resolveLink({ href: "/contact", interim: mailto(site.email, "New project enquiry") }),
  };
}

export const serviceHref = (slug) => `/services/${slug}`;

export function getServiceMenu(services) {
  return services.map((service) => ({
    label: service.shortTitle ?? service.title,
    title: service.title,
    summary: service.summary,
    icon: service.icon,
    href: serviceHref(service.slug),
  }));
}
