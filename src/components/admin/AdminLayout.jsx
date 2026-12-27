/**
 * Shared shell for admin pages.
 * Navigation is filtered by the user's effective RBAC permissions (never hard-coded roles).
 *
 * Desktop (>= 900px): the sidebar is pinned to the viewport; only its link list scrolls, so the
 * brand and Sign out stay visible on long pages.
 * Mobile: a sticky top bar opens a slide-in drawer with a backdrop. Page scroll is locked while it
 * is open; Escape, the backdrop, a link or a route change closes it, and focus is restored.
 * Both have a light/dark theme toggle. After 30 minutes without activity (in any admin tab) the
 * user is warned, then signed out.
 */
import Link from "next/link";
import { useRouter } from "next/router";
import { useCallback, useEffect, useRef, useState } from "react";
import { hasAnyPermission } from "@/lib/rbac";
import { lockScroll, unlockScroll } from "@/lib/scrollLock";
import { broadcastSignOut, useIdleSignOut } from "@/lib/useIdleSignOut";
import AdminUserChip, { refreshAdminMe, useAdminMe } from "./AdminAvatar";
import ThemeToggle from "@/components/ui/ThemeToggle";
import AdminNavIcon from "./AdminNavIcon";

/**
 * Navigation. "Pinned" links are always visible; the rest sit in collapsible sections so the
 * sidebar fits on one screen. The section holding the current page opens automatically, and
 * the open/closed choice is remembered per browser. "My profile" lives on the user chip.
 */
const PINNED = [
  { href: "/admin", label: "Dashboard", icon: "home", perms: ["dashboard.view"] },
  { href: "/admin/notifications", label: "Notifications", icon: "bell", perms: ["notifications.view"] },
];

export const NAV_GROUPS = [
  {
    key: "inbox",
    label: "Inbox",
    items: [
      { href: "/admin/messages", label: "Contact enquiries", icon: "inbox", perms: ["contacts.view", "messages.view"] },
      { href: "/admin/bookings", label: "Call bookings", icon: "calendar", perms: ["contacts.view"] },
      { href: "/admin/applications", label: "Job applications", icon: "briefcase", perms: ["applications.view"] },
      { href: "/admin/newsletter", label: "Newsletter & alerts", icon: "send", perms: ["newsletter.view"] },
    ],
  },
  {
    key: "website",
    label: "Website",
    items: [
      { href: "/admin/company", label: "Company profile", icon: "building", perms: ["content.view"] },
      { href: "/admin/services", label: "Services", icon: "layers", perms: ["content.view"] },
      { href: "/admin/projects", label: "Projects", icon: "folder", perms: ["content.view"] },
      { href: "/admin/posts", label: "Blog posts", icon: "pen", perms: ["content.view"] },
      { href: "/admin/roles", label: "Job listings", icon: "clipboard", perms: ["jobs.view"] },
      { href: "/admin/team", label: "Team", icon: "users", perms: ["content.view"] },
      { href: "/admin/partners", label: "Partners", icon: "handshake", perms: ["content.view"] },
      { href: "/admin/gallery", label: "Gallery", icon: "image", perms: ["content.view"] },
      { href: "/admin/impact", label: "Impact", icon: "heart", perms: ["content.view"] },
    ],
  },
  {
    key: "admin",
    label: "Administration",
    items: [
      { href: "/admin/staff", label: "Staff", icon: "userCog", perms: ["staff.view", "users.view"] },
      { href: "/admin/access-control", label: "Roles & permissions", icon: "lock", perms: ["roles.view"] },
      { href: "/admin/email-templates", label: "Email templates", icon: "template", perms: ["emails.view"] },
      { href: "/admin/email-logs", label: "Email logs", icon: "list", perms: ["emails.view"] },
      { href: "/admin/audit", label: "Audit logs", icon: "shield", perms: ["audit.view"] },
      { href: "/admin/settings", label: "Settings", icon: "settings", perms: ["settings.view", "users.view"] },
    ],
  },
];

const NAV_STATE_KEY = "ojt-admin-nav";
const DEFAULT_OPEN = { inbox: true, website: false, admin: false };

function NavLink({ item, active, onNavigate }) {
  return (
    <li>
      <Link href={item.href} className={active ? "is-active" : undefined} aria-current={active ? "page" : undefined} onClick={onNavigate}>
        <AdminNavIcon name={item.icon} />
        <span>{item.label}</span>
      </Link>
    </li>
  );
}

/** "super_admin" -> "Super admin" */
export function formatRole(role) {
  const text = String(role ?? "staff").replace(/[_-]+/g, " ").trim();
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : "Staff";
}

function MenuIcon({ open }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
    </svg>
  );
}

export default function AdminLayout({ children, role, permissions = [] }) {
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const me = useAdminMe();
  const toggleRef = useRef(null);
  const sidebarRef = useRef(null);

  const hasPermList = Array.isArray(permissions) && permissions.length > 0;
  const allowed = (item) => !hasPermList || hasAnyPermission(permissions, item.perms);
  const visiblePinned = PINNED.filter(allowed);
  const visibleGroups = NAV_GROUPS.map((group) => ({ ...group, items: group.items.filter(allowed) })).filter((group) => group.items.length > 0);
  const isActive = (href) => router.pathname === href;

  // Open sections: remembered per browser; the section with the current page is always open.
  const [open, setOpen] = useState(DEFAULT_OPEN);
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(NAV_STATE_KEY) || "null");
      if (saved && typeof saved === "object") setOpen((prev) => ({ ...prev, ...saved }));
    } catch {
      // ignore unreadable state
    }
  }, []);
  const currentGroup = NAV_GROUPS.find((g) => g.items.some((i) => i.href === router.pathname))?.key;
  useEffect(() => {
    if (currentGroup) setOpen((prev) => (prev[currentGroup] ? prev : { ...prev, [currentGroup]: true }));
  }, [currentGroup]);
  const toggleGroup = (key) =>
    setOpen((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      try {
        localStorage.setItem(NAV_STATE_KEY, JSON.stringify(next));
      } catch {
        // private mode: still works for this page
      }
      return next;
    });

  const closeMenu = useCallback(() => setMenuOpen(false), []);

  // Drawer behaviour: lock page scroll, close on Escape, move focus in and restore it on close.
  useEffect(() => {
    if (!menuOpen) return undefined;
    lockScroll();
    const toggle = toggleRef.current;
    sidebarRef.current?.querySelector("a, button")?.focus();
    const onKey = (event) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      unlockScroll();
      toggle?.focus();
    };
  }, [menuOpen]);

  // Keep the current page's link visible inside the (independently scrolling) sidebar list.
  useEffect(() => {
    const active = sidebarRef.current?.querySelector(".ojt-admin-sidebar__nav a.is-active");
    active?.scrollIntoView({ block: "nearest" });
  }, [router.pathname]);

  // Close the drawer on navigation and when the viewport grows to desktop width.
  useEffect(() => {
    router.events?.on("routeChangeStart", closeMenu);
    const mq = window.matchMedia("(min-width: 900px)");
    const onChange = (event) => event.matches && closeMenu();
    mq.addEventListener?.("change", onChange);
    return () => {
      router.events?.off("routeChangeStart", closeMenu);
      mq.removeEventListener?.("change", onChange);
    };
  }, [router.events, closeMenu]);

  // The server ends the session; every other open admin tab follows via the idle hook.
  async function signOut(reason) {
    await fetch("/api/auth/logout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(reason ? { reason } : {}),
      signal: AbortSignal.timeout(10_000),
    }).catch(() => null);
    broadcastSignOut();
    refreshAdminMe(null);
    window.location.replace(reason ? `/login?reason=${reason}` : "/login");
  }

  // Another tab already signed this browser out: just leave the admin.
  const onSessionEnd = (reason) => (reason === "signed_out" ? window.location.replace("/login") : signOut(reason ?? "idle"));
  const { secondsLeft, stayActive } = useIdleSignOut({ onTimeout: onSessionEnd });

  return (
    <div className={`ojt-admin${menuOpen ? " is-menu-open" : ""}`}>
      <header className="ojt-admin-topbar">
        <Link href="/admin" className="ojt-admin-topbar__brand">OJT Admin</Link>
        <div className="ojt-admin-topbar__actions">
          <ThemeToggle />
          <AdminUserChip me={me} compact />
          <button
            ref={toggleRef}
            type="button"
            className="ojt-admin-topbar__menu"
            aria-expanded={menuOpen}
            aria-controls="admin-sidebar"
            aria-label={menuOpen ? "Close navigation" : "Open navigation"}
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            <MenuIcon open={menuOpen} />
          </button>
        </div>
      </header>

      {secondsLeft !== null && (
        <div className="ojt-admin-idle">
          {/* Announced once; the ticking countdown is visual only so screen readers are not flooded. */}
          <p role="alert">
            No activity for a while: you will be signed out soon.{" "}
            <strong aria-hidden="true">{Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, "0")}</strong>
          </p>
          <button type="button" className="ojt-cms-btn ojt-cms-btn--primary" onClick={stayActive}>Stay signed in</button>
        </div>
      )}

      <button
        type="button"
        className="ojt-admin-backdrop"
        aria-label="Close navigation"
        tabIndex={-1}
        onClick={closeMenu}
      />

      <aside id="admin-sidebar" ref={sidebarRef} className={`ojt-admin-sidebar${menuOpen ? " is-open" : ""}`}>
        <div className="ojt-admin-sidebar__brand">
          <Link href="/admin" className="ojt-admin-sidebar__logo">
            <span className="ojt-admin-sidebar__mark" aria-hidden="true">OJT</span>
            <span>Admin</span>
          </Link>
          <Link href="/" className="ojt-admin-sidebar__site" target="_blank" rel="noopener noreferrer" aria-label="View site (opens in a new tab)" title="View site">
            <AdminNavIcon name="external" size={16} />
          </Link>
        </div>
        <nav className="ojt-admin-sidebar__nav" aria-label="Admin navigation">
          <ul className="ojt-admin-sidebar__pinned">
            {visiblePinned.map((item) => <NavLink key={item.href} item={item} active={isActive(item.href)} onNavigate={closeMenu} />)}
          </ul>
          {visibleGroups.map((group) => {
            const expanded = Boolean(open[group.key]);
            const listId = `admin-nav-${group.key}`;
            return (
              <div key={group.key} className={`ojt-admin-sidebar__group${expanded ? " is-open" : ""}`}>
                <button type="button" className="ojt-admin-sidebar__heading" aria-expanded={expanded} aria-controls={listId} onClick={() => toggleGroup(group.key)}>
                  <span>{group.label}</span>
                  <span className="ojt-admin-sidebar__count">{group.items.length}</span>
                  <AdminNavIcon name="chevron" size={14} className="ojt-admin-sidebar__chevron" />
                </button>
                <ul id={listId} hidden={!expanded}>
                  {group.items.map((item) => <NavLink key={item.href} item={item} active={isActive(item.href)} onNavigate={closeMenu} />)}
                </ul>
              </div>
            );
          })}
        </nav>
        <div className="ojt-admin-sidebar__footer">
          <AdminUserChip me={me} onNavigate={closeMenu} />
          <div className="ojt-admin-sidebar__actions">
            <span className="ojt-admin-sidebar__role">{formatRole(role)}</span>
            <ThemeToggle className="ojt-admin-sidebar__theme" />
            <button type="button" className="ojt-admin-sidebar__signout" onClick={() => signOut()} aria-label="Sign out" title="Sign out">
              <AdminNavIcon name="logout" size={18} />
            </button>
          </div>
        </div>
      </aside>

      <main className="ojt-admin-main">{children}</main>
    </div>
  );
}
