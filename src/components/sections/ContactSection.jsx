import { useId, useRef, useState } from "react";
import CalEmbed, { callLength } from "@/components/ui/CalEmbed";
import ContactForm from "@/components/ui/ContactForm";
import Icon from "@/components/ui/Icon";
import { socialLinks } from "@/data/site";

/**
 * Contact section, replicating johnokyere.xyz/contact (components/sections/contact-section.tsx):
 * heading, intro and a ruled list of ways to reach us on the left; a "Book a call / Send a message"
 * switcher on the right with the Cal.com calendar inline or the message form.
 */
export default function ContactSection({ site, headingLevel: Heading = "h1", initialTab }) {
  const booking = site.booking ?? {};
  const canBook = Boolean(booking.enabled && /^[a-z0-9_-]+(\/[a-z0-9_-]+)?$/i.test(booking.calLink ?? ""));
  const [tab, setTab] = useState(canBook ? (initialTab ?? "book") : "message");
  const tabRefs = useRef({});
  const cardRef = useRef(null);
  const baseId = useId().replace(/:/g, "");
  const length = canBook ? callLength(booking.calLink) : null;

  /** Opens a tab and, when the card is off screen (phones), scrolls to it. */
  function openTab(next) {
    setTab(next);
    const card = cardRef.current;
    if (card && card.getBoundingClientRect().top > window.innerHeight * 0.6) {
      card.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  const tabs = canBook
    ? [
        { key: "book", label: "Book a call" },
        { key: "message", label: "Send a message" },
      ]
    : [{ key: "message", label: "Send a message" }];

  const rows = [
    ...(canBook ? [{ label: "Intro call", meta: `Free${length ? ` · ${length}` : ""}`, onClick: () => openTab("book") }] : []),
    { label: site.email, meta: "Email", href: `mailto:${site.email}` },
    { label: site.phone.display, meta: "Phone", href: site.phone.href },
    ...(site.whatsapp ? [{ label: "WhatsApp", meta: "Chat", href: `https://wa.me/${site.whatsapp}`, external: true }] : []),
    { label: `${site.address.city}, ${site.address.country}`, meta: "On site and remote" },
    { label: "Worldwide", meta: "Remote" },
    ...(site.hours?.verified ? [{ label: site.hours.days, meta: site.hours.time }] : []),
    ...socialLinks(site.socials).map((s) => ({ label: s.label, meta: "Profile", href: s.url, external: true })),
  ];

  function onTabKey(e) {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    const i = tabs.findIndex((item) => item.key === tab);
    const next = tabs[(i + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length].key;
    setTab(next);
    tabRefs.current[next]?.focus();
  }

  return (
    <section id="contact" className="ojt-contactx" aria-labelledby={`${baseId}-title`}>
      <div className="ojt-container ojt-contactx__grid">
        <div className="ojt-contactx__aside">
          <Heading id={`${baseId}-title`} className="ojt-contactx__title">
            Have a project in mind?
          </Heading>
          <p className="ojt-contactx__intro">
            Book a free intro call, or send us a message about your project. We reply within one business day.
          </p>
          <ul className="ojt-contactx__rows">
            {rows.map((row) => {
              const content = (
                <>
                  <span className="ojt-contactx__row-label">{row.label}</span>
                  <span className="ojt-contactx__row-meta">
                    {row.meta}
                    {row.external && <Icon name="arrowUpRight" size={14} />}
                  </span>
                </>
              );
              return (
                <li key={`${row.label}-${row.meta}`}>
                  {row.href ? (
                    <a
                      href={row.href}
                      className="ojt-contactx__row is-link"
                      {...(row.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                    >
                      {content}
                    </a>
                  ) : row.onClick ? (
                    <button type="button" onClick={row.onClick} className="ojt-contactx__row is-link">
                      {content}
                    </button>
                  ) : (
                    <div className="ojt-contactx__row">{content}</div>
                  )}
                </li>
              );
            })}
          </ul>
        </div>

        <div ref={cardRef} className="ojt-contactx__main">
          <div role="tablist" aria-label="Ways to get in touch" className="ojt-contactx__tabs">
            {tabs.map((item) => (
              <button
                key={item.key}
                ref={(el) => {
                  tabRefs.current[item.key] = el;
                }}
                type="button"
                role="tab"
                id={`${baseId}-tab-${item.key}`}
                aria-selected={tab === item.key}
                aria-controls={`${baseId}-panel-${item.key}`}
                tabIndex={tab === item.key ? 0 : -1}
                onClick={() => setTab(item.key)}
                onKeyDown={onTabKey}
                className={`ojt-contactx__tab${tab === item.key ? " is-active" : ""}`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {canBook && (
            <div
              role="tabpanel"
              id={`${baseId}-panel-book`}
              aria-labelledby={`${baseId}-tab-book`}
              hidden={tab !== "book"}
              className="ojt-contactx__panel"
            >
              <CalEmbed calLink={booking.calLink} name={site.name} hideDetails className="ojt-contactx__cal" />
              <p className="ojt-contactx__note">Times show in your own time zone. We work from Accra, Ghana (GMT).</p>
            </div>
          )}
          <div
            role="tabpanel"
            id={`${baseId}-panel-message`}
            aria-labelledby={`${baseId}-tab-message`}
            hidden={tab !== "message"}
            className="ojt-contactx__panel ojt-contactx__card"
          >
            <ContactForm />
          </div>
        </div>
      </div>
    </section>
  );
}
