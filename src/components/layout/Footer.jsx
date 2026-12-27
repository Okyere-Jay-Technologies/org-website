import Link from "next/link";
import Icon from "@/components/ui/Icon";
import Logo from "@/components/ui/Logo";
import SocialLinks from "@/components/ui/SocialLinks";
import { getFooterNav, serviceHref } from "@/data/navigation";
import { addressLines } from "@/data/site";
import { useSiteData } from "./SiteData";
import NewsletterForm from "@/components/ui/NewsletterForm";

function LinkList({ id, title, links, className = "" }) {
  return (
    <nav className={`ojt-footer__col ${className}`.trim()} aria-labelledby={id}>
      <h2 id={id} className="ojt-footer__title">
        {title}
      </h2>
      <ul>
        {links.map((link) => (
          <li key={link.href}>
            <Link href={link.href}>{link.label}</Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export default function Footer() {
  const { site, services } = useSiteData();
  const { company, resources, legal } = getFooterNav();
  const year = new Date().getFullYear();
  const bookingOn = Boolean(site.booking?.enabled);
  const serviceLinks = services.map((s) => ({ href: serviceHref(s.slug), label: s.shortTitle ?? s.title }));
  const resourceLinks = bookingOn ? resources : resources.filter((link) => link.href !== "/book");

  return (
    <footer className="ojt-footer">
      <div className="ojt-container">
        <div className="ojt-footer__top">
          <div className="ojt-footer__brand">
            <Logo variant="full" height={88} />
            <p className="ojt-footer__blurb">{site.message}</p>
            {site.regions?.length > 0 && (
              <p className="ojt-footer__regions">
                Headquartered in Accra, serving clients across {site.regions
                  .map((r) => (r.name === "United States" ? "the United States" : r.name))
                  .join(", ")
                  .replace(/, ([^,]*)$/, " and $1")}.
              </p>
            )}
            <SocialLinks socials={site.socials} name={site.name} />
          </div>

          <LinkList id="footer-services" title="Services" links={serviceLinks} className="ojt-footer__col--services" />
          <LinkList id="footer-company" title="Company" links={company} />
          <LinkList id="footer-resources" title="Resources" links={resourceLinks} />

          <div className="ojt-footer__col ojt-footer__col--contact">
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
              {site.hours?.verified && (
                <li>
                  <Icon name="clock" size={18} />
                  <span>
                    {site.hours.days}, {site.hours.time}
                  </span>
                </li>
              )}
            </ul>
          </div>
        </div>

        <div className="ojt-footer__newsletter">
          <div>
            <h2 className="ojt-footer__title">Newsletter</h2>
            <p>Job openings, company news and insights. About one email a month.</p>
          </div>
          <NewsletterForm compact source="footer" />
        </div>

        <div className="ojt-footer__bottom">
          <p>
            &copy; {year} {site.name}. All rights reserved.
          </p>
          <ul className="ojt-footer__legal">
            {legal.map((link) => (
              <li key={link.href}>
                <Link href={link.href}>{link.label}</Link>
              </li>
            ))}
          </ul>
          <a href="#top" className="ojt-footer__top-link">
            Back to top <Icon name="arrowUp" size={16} />
          </a>
        </div>
      </div>
    </footer>
  );
}
