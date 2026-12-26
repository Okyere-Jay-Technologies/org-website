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

const pathOf = (href) => href.split("#")[0].split("?")[0];

const isCurrent = (router, href) => {
  const path = pathOf(router.asPath);
  if (href.includes("#") || href.startsWith("mailto:")) return false;
  return href === "/" ? path === "/" : path === href || path.startsWith(`${href}/`);
};

const hasMenu = (item) => item.menu === "services" || Boolean(item.children);

/** True when the current page is the item itself or one of its children. */
const isSectionCurrent = (router, item) =>
  isCurrent(router, item.href) || (item.children ?? []).some((child) => isCurrent(router, child.href));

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

function Dropdown({ items, id, onNavigate, router }) {
  return (
    <ul className="ojt-dropdown" id={id}>
      {items.map((item) => (
        <li key={item.href}>
          <Link
            href={item.href}
            className="ojt-dropdown__item"
            onClick={onNavigate}
            aria-current={isCurrent(router, item.href) ? "page" : undefined}
          >
            <span className="ojt-dropdown__title">{item.label}</span>
            {item.description && <span className="ojt-dropdown__text">{item.description}</span>}
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default function Header() {
  const router = useRouter();
  const nav = getMainNav();
  const { site, services } = useSiteData();
  const serviceMenu = getServiceMenu(services);
  const cta = getContactCta(site);

  const [scrolled, setScrolled] = useState(false);
  // Label of the open desktop menu, or null.
  const [openMenu, setOpenMenu] = useState(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  // Label of the expanded section in the mobile drawer, or null.
  const [drawerSection, setDrawerSection] = useState(null);

  const baseId = useId();
  const drawerId = `${baseId}-drawer`;
  const menuId = (label) => `${baseId}-menu-${label.toLowerCase()}`;
  const itemRefs = useRef({});
  const buttonRefs = useRef({});
  const drawerRef = useRef(null);
  const drawerButtonRef = useRef(null);
  const closeTimer = useRef(null);

  const closeMenu = useCallback(() => setOpenMenu(null), []);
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
      setOpenMenu(null);
      setDrawerOpen(false);
    };
    router.events.on("routeChangeStart", onRoute);
    router.events.on("hashChangeStart", onRoute);
    return () => {
      router.events.off("routeChangeStart", onRoute);
      router.events.off("hashChangeStart", onRoute);
    };
  }, [router.events]);

  // Open menu: Escape closes and returns focus to its button; clicking outside closes.
  useEffect(() => {
    if (!openMenu) return undefined;
    const onKey = (event) => {
      if (event.key === "Escape") {
        setOpenMenu(null);
        buttonRefs.current[openMenu]?.focus();
      }
    };
    const onPointer = (event) => {
      if (!itemRefs.current[openMenu]?.contains(event.target)) setOpenMenu(null);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [openMenu]);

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

  // Hover opens menus on devices that can hover; a short delay avoids flicker.
  const canHover = () => window.matchMedia("(hover: hover)").matches;
  const hoverOpen = (label) => {
    if (!canHover()) return;
    clearTimeout(closeTimer.current);
    setOpenMenu(label);
  };
  const hoverClose = () => {
    if (!canHover()) return;
    closeTimer.current = setTimeout(() => setOpenMenu(null), 150);
  };
  useEffect(() => () => clearTimeout(closeTimer.current), []);

  const drawerChildren = (item) =>
    item.menu === "services"
      ? [{ label: "All services", href: "/services" }, ...serviceMenu.map((s) => ({ label: s.title, href: s.href }))]
      : item.children;

  return (
    <header className={`ojt-header${scrolled ? " is-scrolled" : ""}${openMenu ? " has-menu" : ""}`}>
      <a href="#main-content" className="ojt-skip-link">
        Skip to content
      </a>
      <div className="ojt-header__bar ojt-container">
        <Logo priority height={48} className="ojt-header__logo" />

        <nav className="ojt-nav" aria-label="Main">
          <ul className="ojt-nav__list">
            {nav.map((item) => {
              const current = isSectionCurrent(router, item);
              if (!hasMenu(item)) {
                return (
                  <li key={item.label} className="ojt-nav__item">
                    <Link
                      href={item.href}
                      className={`ojt-nav__link${current ? " is-current" : ""}`}
                      aria-current={isCurrent(router, item.href) ? "page" : undefined}
                    >
                      {item.label}
                    </Link>
                  </li>
                );
              }
              const open = openMenu === item.label;
              const mega = item.menu === "services";
              return (
                <li
                  key={item.label}
                  className={`ojt-nav__item${mega ? "" : " ojt-nav__item--dropdown"}`}
                  ref={(node) => {
                    itemRefs.current[item.label] = node;
                  }}
                  onMouseEnter={() => hoverOpen(item.label)}
                  onMouseLeave={hoverClose}
                >
                  <button
                    ref={(node) => {
                      buttonRefs.current[item.label] = node;
                    }}
                    type="button"
                    className={`ojt-nav__link${current ? " is-current" : ""}`}
                    aria-expanded={open}
                    aria-controls={menuId(item.label)}
                    onClick={() => setOpenMenu(open ? null : item.label)}
                  >
                    {item.label}
                    <Icon name="chevronDown" size={16} className="ojt-nav__chevron" />
                  </button>
                  <div className={`ojt-nav__panel${mega ? "" : " ojt-nav__panel--dropdown"}`} hidden={!open}>
                    {mega ? (
                      <ServicesMenu items={serviceMenu} id={menuId(item.label)} onNavigate={closeMenu} />
                    ) : (
                      <Dropdown items={item.children} id={menuId(item.label)} onNavigate={closeMenu} router={router} />
                    )}
                  </div>
                </li>
              );
            })}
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
            {nav.map((item) => {
              if (!hasMenu(item)) {
                return (
                  <li key={item.label}>
                    <Link href={item.href} className="ojt-drawer__link" onClick={() => setDrawerOpen(false)}>
                      {item.label}
                    </Link>
                  </li>
                );
              }
              const expanded = drawerSection === item.label;
              const sectionId = `${drawerId}-${item.label.toLowerCase()}`;
              return (
                <li key={item.label}>
                  <button
                    type="button"
                    className="ojt-drawer__link"
                    aria-expanded={expanded}
                    aria-controls={sectionId}
                    onClick={() => setDrawerSection(expanded ? null : item.label)}
                  >
                    {item.label}
                    <Icon name="chevronDown" size={20} className="ojt-drawer__chevron" />
                  </button>
                  <ul id={sectionId} className="ojt-drawer__sub" hidden={!expanded}>
                    {drawerChildren(item).map((child) => (
                      <li key={child.href}>
                        <Link href={child.href} onClick={() => setDrawerOpen(false)}>
                          {child.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </li>
              );
            })}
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
