import { useCallback, useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import Button from "@/components/ui/Button";
import Icon from "@/components/ui/Icon";
import Logo from "@/components/ui/Logo";
import ThemeToggle from "@/components/ui/ThemeToggle";
import { getContactCta, getMainNav, getServiceMenu } from "@/data/navigation";
import { useSiteData } from "./SiteData";
import { lockScroll, unlockScroll } from "@/lib/scrollLock";

const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

const isCurrent = (router, href) => {
  const path = router.asPath.split("#")[0].split("?")[0];
  if (href.startsWith("/#") || href.startsWith("mailto:")) return false;
  return href === "/" ? path === "/" : path === href || path.startsWith(`${href}/`);
};

function ServicesMenu({ items, id, onNavigate }) {
  return (
    <div className="ojt-mega" id={id}>
      <div className="ojt-mega__inner">
        <div className="ojt-mega__intro">
          <p className="ojt-eyebrow">What we do</p>
          <p className="ojt-mega__lead">
            One team across every practice area. We help you choose the right technology and deliver it.
          </p>
          <Link href="/services" className="ojt-link-arrow" onClick={onNavigate}>
            All services <Icon name="arrowRight" size={18} />
          </Link>
        </div>
        <ul className="ojt-mega__grid">
          {items.map((item) => (
            <li key={item.href}>
              <Link href={item.href} className="ojt-mega__item" onClick={onNavigate}>
                <span className="ojt-mega__icon">
                  <Icon name={item.icon} />
                </span>
                <span>
                  <span className="ojt-mega__title">{item.title}</span>
                  <span className="ojt-mega__summary">{item.summary}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export default function Header() {
  const router = useRouter();
  const nav = getMainNav();
  const { site, services } = useSiteData();
  const serviceMenu = getServiceMenu(services);
  const cta = getContactCta(site);

  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerServicesOpen, setDrawerServicesOpen] = useState(false);

  const menuId = useId();
  const drawerId = useId();
  const drawerServicesId = useId();
  const menuWrapRef = useRef(null);
  const menuButtonRef = useRef(null);
  const drawerRef = useRef(null);
  const drawerButtonRef = useRef(null);
  const closeTimer = useRef(null);

  const closeMenu = useCallback(() => setMenuOpen(false), []);
  const closeDrawer = useCallback(() => {
    setDrawerOpen(false);
    drawerButtonRef.current?.focus();
  }, []);

  // Header background once the page scrolls.
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close menus on navigation.
  useEffect(() => {
    const onRoute = () => {
      setMenuOpen(false);
      setDrawerOpen(false);
    };
    router.events.on("routeChangeStart", onRoute);
    router.events.on("hashChangeStart", onRoute);
    return () => {
      router.events.off("routeChangeStart", onRoute);
      router.events.off("hashChangeStart", onRoute);
    };
  }, [router.events]);

  // Mega menu: Escape closes and returns focus; clicking outside closes.
  useEffect(() => {
    if (!menuOpen) return undefined;
    const onKey = (event) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    };
    const onPointer = (event) => {
      if (!menuWrapRef.current?.contains(event.target)) setMenuOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [menuOpen]);

  // Drawer: lock scroll, trap focus, Escape closes, closes when resized to desktop.
  useEffect(() => {
    if (!drawerOpen) return undefined;
    lockScroll();
    const drawer = drawerRef.current;
    drawer?.querySelector(FOCUSABLE)?.focus();

    const onKey = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeDrawer();
        return;
      }
      if (event.key !== "Tab" || !drawer) return;
      const focusable = [...drawer.querySelectorAll(FOCUSABLE)].filter((el) => el.offsetParent !== null);
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    const desktop = window.matchMedia("(min-width: 1100px)");
    const onDesktop = (event) => event.matches && setDrawerOpen(false);

    document.addEventListener("keydown", onKey);
    desktop.addEventListener("change", onDesktop);
    return () => {
      document.removeEventListener("keydown", onKey);
      desktop.removeEventListener("change", onDesktop);
      unlockScroll();
    };
  }, [drawerOpen, closeDrawer]);

  // Hover opens the mega menu on devices that can hover; a short delay avoids flicker.
  const hoverOpen = () => {
    if (!window.matchMedia("(hover: hover)").matches) return;
    clearTimeout(closeTimer.current);
    setMenuOpen(true);
  };
  const hoverClose = () => {
    if (!window.matchMedia("(hover: hover)").matches) return;
    closeTimer.current = setTimeout(() => setMenuOpen(false), 150);
  };
  useEffect(() => () => clearTimeout(closeTimer.current), []);

  return (
    <header className={`ojt-header${scrolled ? " is-scrolled" : ""}${menuOpen ? " has-menu" : ""}`}>
      <a href="#main-content" className="ojt-skip-link">
        Skip to content
      </a>
      <div className="ojt-header__bar ojt-container">
        <Logo priority height={48} className="ojt-header__logo" />

        <nav className="ojt-nav" aria-label="Main">
          <ul className="ojt-nav__list">
            {nav.map((item) =>
              item.menu === "services" ? (
                <li
                  key={item.label}
                  className="ojt-nav__item"
                  ref={menuWrapRef}
                  onMouseEnter={hoverOpen}
                  onMouseLeave={hoverClose}
                >
                  <button
                    ref={menuButtonRef}
                    type="button"
                    className={`ojt-nav__link${isCurrent(router, item.href) ? " is-current" : ""}`}
                    aria-expanded={menuOpen}
                    aria-controls={menuId}
                    onClick={() => setMenuOpen((open) => !open)}
                  >
                    {item.label}
                    <Icon name="chevronDown" size={16} className="ojt-nav__chevron" />
                  </button>
                  <div className="ojt-nav__panel" hidden={!menuOpen}>
                    <ServicesMenu items={serviceMenu} id={menuId} onNavigate={closeMenu} />
                  </div>
                </li>
              ) : (
                <li key={item.label} className="ojt-nav__item">
                  <Link
                    href={item.href}
                    className={`ojt-nav__link${isCurrent(router, item.href) ? " is-current" : ""}`}
                    aria-current={isCurrent(router, item.href) ? "page" : undefined}
                  >
                    {item.label}
                  </Link>
                </li>
              ),
            )}
          </ul>
        </nav>

        <div className="ojt-header__actions">
          <ThemeToggle />
          <Button href={cta.href} size="md" className="ojt-header__cta">
            {cta.label}
          </Button>
          <button
            ref={drawerButtonRef}
            type="button"
            className="ojt-header__burger"
            aria-expanded={drawerOpen}
            aria-controls={drawerId}
            aria-label="Open menu"
            onClick={() => setDrawerOpen(true)}
          >
            <Icon name="menu" />
          </button>
        </div>
      </div>

      <div
        className={`ojt-drawer${drawerOpen ? " is-open" : ""}`}
        id={drawerId}
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        hidden={!drawerOpen}
      >
        <div className="ojt-drawer__head">
          <Logo height={36} />
          <button type="button" className="ojt-drawer__close" aria-label="Close menu" onClick={closeDrawer}>
            <Icon name="close" />
          </button>
        </div>
        <nav aria-label="Mobile" className="ojt-drawer__nav">
          <ul>
            {nav.map((item) =>
              item.menu === "services" ? (
                <li key={item.label}>
                  <button
                    type="button"
                    className="ojt-drawer__link"
                    aria-expanded={drawerServicesOpen}
                    aria-controls={drawerServicesId}
                    onClick={() => setDrawerServicesOpen((open) => !open)}
                  >
                    {item.label}
                    <Icon name="chevronDown" size={20} className="ojt-drawer__chevron" />
                  </button>
                  <ul id={drawerServicesId} className="ojt-drawer__sub" hidden={!drawerServicesOpen}>
                    <li>
                      <Link href="/services">All services</Link>
                    </li>
                    {serviceMenu.map((service) => (
                      <li key={service.href}>
                        <Link href={service.href}>{service.title}</Link>
                      </li>
                    ))}
                  </ul>
                </li>
              ) : (
                <li key={item.label}>
                  <Link href={item.href} className="ojt-drawer__link" onClick={() => setDrawerOpen(false)}>
                    {item.label}
                  </Link>
                </li>
              ),
            )}
          </ul>
        </nav>
        <div className="ojt-drawer__foot">
          <Button href={cta.href} size="lg" className="ojt-drawer__cta">
            {cta.label}
          </Button>
          <a href={`mailto:${site.email}`} className="ojt-drawer__contact">
            <Icon name="mail" size={18} /> {site.email}
          </a>
          <a href={site.phone.href} className="ojt-drawer__contact">
            <Icon name="phone" size={18} /> {site.phone.display}
          </a>
          <div className="ojt-drawer__theme">
            <span>Theme</span>
            <ThemeToggle />
          </div>
        </div>
      </div>
      {drawerOpen && <div className="ojt-drawer__backdrop" aria-hidden="true" onClick={closeDrawer} />}
    </header>
  );
}
