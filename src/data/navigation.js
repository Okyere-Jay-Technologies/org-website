import { resolveLink } from "./routes.js";
import { serviceHref, services } from "./services.js";
import { mailto } from "./site.js";

/**
 * Main navigation. `href` is the final page; `interim` is used until that page is live.
 * Items with neither a live page nor an interim target are hidden.
 */
export const MAIN_NAV = [
  { label: "Services", href: "/services", menu: "services" },
  { label: "Solutions", href: "/solutions", interim: null },
  { label: "Industries", href: "/industries", interim: "/#industries" },
  { label: "Projects", href: "/projects", interim: "/#projects" },
  { label: "Insights", href: "/insights", interim: null },
  { label: "About", href: "/about" },
];

export function getMainNav() {
  return MAIN_NAV.map((item) => ({ ...item, href: resolveLink(item) })).filter((item) => item.href);
}

/** Primary call to action: the contact page once it exists, email until then. */
export function getContactCta() {
  return {
    label: "Start a project",
    href: resolveLink({ href: "/contact", interim: mailto("New project enquiry") }),
  };
}

export function getServiceMenu() {
  return services.map((service) => ({
    label: service.shortTitle ?? service.title,
    title: service.title,
    summary: service.summary,
    icon: service.icon,
    href: serviceHref(service.slug),
  }));
}
