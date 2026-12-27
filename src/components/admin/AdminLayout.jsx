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

const NAV_GROUPS = [
  {
    label: "Overview",
    items: [
      { href: "/admin", label: "Dashboard", perms: ["dashboard.view"] },
      { href: "/admin/notifications", label: "Notifications & reminders", perms: ["notifications.view"] },
      { href: "/admin/profile", label: "My profile", perms: ["dashboard.view"] },
    ],
  },
  {
    label: "Content",
    items: [
      { href: "/admin/company", label: "Company profile", perms: ["content.view"] },
      { href: "/admin/services", label: "Services", perms: ["content.view"] },
      { href: "/admin/projects", label: "Projects", perms: ["content.view"] },
      { href: "/admin/posts", label: "Blog posts", perms: ["content.view"] },
      { href: "/admin/team", label: "Team", perms: ["content.view"] },
      { href: "/admin/partners", label: "Partners", perms: ["content.view"] },
      { href: "/admin/gallery", label: "Gallery", perms: ["content.view"] },
      { href: "/admin/impact", label: "Impact", perms: ["content.view"] },
    ],
  },
  {
    label: "Operations",
    items: [
      { href: "/admin/messages", label: "Contact enquiries", perms: ["contacts.view", "messages.view"] },
      { href: "/admin/bookings", label: "Call bookings", perms: ["contacts.view"] },
      { href: "/admin/newsletter", label: "Newsletter & alerts", perms: ["newsletter.view"] },
      { href: "/admin/roles", label: "Job listings", perms: ["jobs.view"] },
      { href: "/admin/applications", label: "Job applications", perms: ["applications.view"] },
    ],
  },
  {
    label: "Administration",
    items: [
      { href: "/admin/staff", label: "Staff management", perms: ["staff.view", "users.view"] },
      { href: "/admin/access-control", label: "Roles & permissions", perms: ["roles.view"] },
      { href: "/admin/email-templates", label: "Email templates", perms: ["emails.view"] },
      { href: "/admin/email-logs", label: "Email delivery logs", perms: ["emails.view"] },
      { href: "/admin/audit", label: "Audit logs", perms: ["audit.view"] },
      { href: "/admin/settings", label: "System settings", perms: ["settings.view", "users.view"] },
    ],
  },
];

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
  const visibleGroups = NAV_GROUPS.map((group) => ({
    ...group,
    items: hasPermList ? group.items.filter((item) => hasAnyPermission(permissions, item.perms)) : group.items,
  })).filter((group) => group.items.length > 0);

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
          <Link href="/admin">OJT Admin</Link>
          <Link href="/" className="ojt-admin-sidebar__site" target="_blank" rel="noopener noreferrer">View site ↗</Link>
        </div>
        <nav className="ojt-admin-sidebar__nav" aria-label="Admin navigation">
          {visibleGroups.map((group) => (
            <div key={group.label} className="ojt-admin-sidebar__group">
              <p className="ojt-admin-sidebar__heading">{group.label}</p>
              <ul>
                {group.items.map((item) => {
                  const active = router.pathname === item.href;
                  return (
                    <li key={item.href}>
                      <Link href={item.href} className={active ? "is-active" : undefined} aria-current={active ? "page" : undefined} onClick={closeMenu}>
                        {item.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>
        <div className="ojt-admin-sidebar__footer">
          <AdminUserChip me={me} onNavigate={closeMenu} />
          <span className="ojt-admin-sidebar__role">{formatRole(role)}</span>
          <div className="ojt-admin-sidebar__actions">
            <ThemeToggle className="ojt-admin-sidebar__theme" />
            <button type="button" className="ojt-admin-sidebar__signout" onClick={() => signOut()}>Sign out</button>
          </div>
        </div>
      </aside>

      <main className="ojt-admin-main">{children}</main>
    </div>
  );
}
