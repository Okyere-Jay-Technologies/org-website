/**
 * Shared shell for admin pages.
 * Dynamically filters navigation using the user's effective RBAC permissions
 * (never hardcoded roles) and supports responsive mobile drawer navigation.
 */
import Link from "next/link";
import { useRouter } from "next/router";
import { useState } from "react";
import { hasAnyPermission } from "@/lib/rbac";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

const NAV_GROUPS = [
  {
    label: "Overview",
    items: [
      { href: "/admin", label: "Dashboard", perms: ["dashboard.view"] },
      { href: "/admin/notifications", label: "Notifications & Reminders", perms: ["notifications.view"] },
      { href: "/admin/profile", label: "My Profile & Preferences", perms: ["dashboard.view"] },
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

export default function AdminLayout({ children, role, permissions = [] }) {
  const router = useRouter();
  const supabase = getSupabaseBrowserClient();
  const [menuOpen, setMenuOpen] = useState(false);

  const hasPermList = Array.isArray(permissions) && permissions.length > 0;
  const visibleGroups = NAV_GROUPS.map((group) => ({
    ...group,
    items: hasPermList ? group.items.filter((item) => hasAnyPermission(permissions, item.perms)) : group.items,
  })).filter((group) => group.items.length > 0);

  async function signOut() {
    if (supabase) await supabase.auth.signOut();
    router.push("/admin/login");
  }

  return (
    <div className="ojt-admin">
      <button
        type="button"
        className="ojt-admin-mobile-toggle"
        aria-expanded={menuOpen}
        aria-controls="admin-sidebar"
        onClick={() => setMenuOpen((prev) => !prev)}
      >
        {menuOpen ? "Close menu" : "Menu"}
      </button>
      <aside id="admin-sidebar" className={`ojt-admin-sidebar${menuOpen ? " is-open" : ""}`}>
        <p className="ojt-admin-sidebar__brand">
          <Link href="/admin">OJT Admin</Link>
        </p>
        <nav aria-label="Admin navigation">
          {visibleGroups.map((group) => (
            <div key={group.label} className="ojt-admin-sidebar__group">
              <p className="ojt-admin-sidebar__heading">{group.label}</p>
              <ul>
                {group.items.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className={router.pathname === item.href ? "is-active" : ""}
                      onClick={() => setMenuOpen(false)}
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
        <div className="ojt-admin-sidebar__footer">
          <span>{role ?? "staff"}</span>
          <button type="button" onClick={signOut}>Sign out</button>
        </div>
      </aside>
      <main className="ojt-admin-main">{children}</main>
    </div>
  );
}
