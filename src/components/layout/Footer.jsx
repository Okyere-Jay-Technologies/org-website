import Link from "next/link";
import Button from "@/components/ui/Button";
import Icon from "@/components/ui/Icon";
import Logo from "@/components/ui/Logo";
import { getContactCta, serviceHref } from "@/data/navigation";
import { resolveLink } from "@/data/routes";
import { addressLines } from "@/data/site";
import { useSiteData } from "./SiteData";

const COMPANY = [
  { label: "About us", href: "/about" },
  { label: "Projects", href: "/projects", interim: "/#projects" },
  { label: "Industries", href: "/industries", interim: "/#industries" },
  { label: "Solutions", href: "/solutions" },
  { label: "Insights", href: "/insights" },
  { label: "Contact", href: "/contact" },
];

const LEGAL = [
  { label: "Privacy Policy", href: "/privacy" },
  { label: "Terms and Conditions", href: "/terms" },
];

const live = (links) => links.map((link) => ({ ...link, href: resolveLink(link) })).filter((link) => link.href);

function FooterLink({ href, children }) {
  return <Link href={href}>{children}</Link>;
}

export default function Footer() {
  const { site, services } = useSiteData();
  const cta = getContactCta(site);
  const company = live(COMPANY);
  const legal = live(LEGAL);
  const year = new Date().getFullYear();

  return (
    <footer className="ojt-footer">
      <div className="ojt-container">
        <div className="ojt-footer__top">
          <div className="ojt-footer__brand">
            <Logo variant="full" height={104} />
            <p className="ojt-footer__blurb">{site.message}</p>
            <Button href={cta.href} variant="secondary">
              {cta.label}
            </Button>
          </div>

          <nav className="ojt-footer__col" aria-labelledby="footer-services">
            <h2 id="footer-services" className="ojt-footer__title">
              Services
            </h2>
            <ul>
              {services.map((service) => (
                <li key={service.slug}>
                  <FooterLink href={serviceHref(service.slug)}>{service.title}</FooterLink>
                </li>
              ))}
            </ul>
          </nav>

          <nav className="ojt-footer__col" aria-labelledby="footer-company">
            <h2 id="footer-company" className="ojt-footer__title">
              Company
            </h2>
            <ul>
              {company.map((link) => (
                <li key={link.label}>
                  <FooterLink href={link.href}>{link.label}</FooterLink>
                </li>
              ))}
            </ul>
          </nav>

          <div className="ojt-footer__col">
            <h2 className="ojt-footer__title">Contact</h2>
            <ul className="ojt-footer__contact">
              <li>
                <Icon name="mail" size={18} />
                <a href={`mailto:${site.email}`}>{site.email}</a>
              </li>
              <li>
                <Icon name="phone" size={18} />
                <a href={site.phone.href}>{site.phone.display}</a>
              </li>
              <li>
                <Icon name="pin" size={18} />
                <address>
                  {addressLines(site).map((line) => (
                    <span key={line}>{line}</span>
                  ))}
                </address>
              </li>
              {site.hours.verified && (
                <li>
                  <Icon name="clock" size={18} />
                  <span>
                    {site.hours.days}, {site.hours.time}
                  </span>
                </li>
              )}
            </ul>
            {site.socials.length > 0 && (
              <ul className="ojt-footer__social">
                {site.socials.map((social) => (
                  <li key={social.url}>
                    <a href={social.url} target="_blank" rel="noopener noreferrer" aria-label={social.label}>
                      <Icon name={social.icon} size={20} />
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="ojt-footer__bottom">
          <p>
            &copy; {year} {site.name}. All rights reserved.
          </p>
          {legal.length > 0 && (
            <ul className="ojt-footer__legal">
              {legal.map((link) => (
                <li key={link.label}>
                  <FooterLink href={link.href}>{link.label}</FooterLink>
                </li>
              ))}
            </ul>
          )}
          <p>
            {site.address.city}, {site.address.country}
          </p>
        </div>
      </div>
    </footer>
  );
}
