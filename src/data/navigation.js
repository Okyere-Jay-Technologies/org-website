import { resolveLink } from "./routes.js";
import { mailto } from "./site.js";

/**
 * Main navigation. `href` is the final page; `interim` is used until that page is live.
 * Items with neither a live page nor an interim target are hidden.
 */
export const MAIN_NAV = [
  { label: "Services", href: "/services", menu: "services" },
  { label: "Industries", href: "/industries", interim: "/#industries" },
  { label: "Projects", href: "/projects", interim: "/#projects" },
  { label: "Insights", href: "/insights", interim: null },
  { label: "About", href: "/about" },
];

export function getMainNav() {
  return MAIN_NAV.map((item) => ({ ...item, href: resolveLink(item) })).filter((item) => item.href);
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
