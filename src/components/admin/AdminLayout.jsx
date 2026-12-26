/**
 * Shared shell for admin CMS pages.
 * Filters navigation links by role so staff only see sections they can access.
 */
import Link from "next/link";
import { useRouter } from "next/router";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

const NAV = [
  { href: "/admin", label: "Dashboard", roles: ["admin", "editor", "hr"] },
  { href: "/admin/services", label: "Services", roles: ["admin", "editor"] },
  { href: "/admin/projects", label: "Projects", roles: ["admin", "editor"] },
  { href: "/admin/posts", label: "Blog posts", roles: ["admin", "editor"] },
  { href: "/admin/team", label: "Team", roles: ["admin", "editor"] },
  { href: "/admin/partners", label: "Partners", roles: ["admin", "editor"] },
  { href: "/admin/gallery", label: "Gallery", roles: ["admin", "editor"] },
  { href: "/admin/impact", label: "Impact", roles: ["admin", "editor"] },
  { href: "/admin/messages", label: "Messages", roles: ["admin", "editor"] },
  { href: "/admin/roles", label: "Open roles", roles: ["admin", "hr"] },
  { href: "/admin/applications", label: "Applications", roles: ["admin", "hr"] },
  { href: "/admin/audit", label: "Activity log", roles: ["admin"] },
  { href: "/admin/settings", label: "Settings", roles: ["admin"] },
];

export default function AdminLayout({ children, role }) {
  const router = useRouter();
  const supabase = getSupabaseBrowserClient();
  const links = role ? NAV.filter((item) => item.roles.includes(role)) : NAV;

  async function signOut() {
    if (supabase) await supabase.auth.signOut();
    router.push("/admin/login");
  }

  return (
    <div className="ojt-admin">
      <aside className="ojt-admin-sidebar">
        <p className="ojt-admin-sidebar__brand">OJT Admin</p>
        <nav aria-label="Admin navigation">
          <ul>
            {links.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className={router.pathname === item.href ? "is-active" : ""}>
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="ojt-admin-sidebar__footer">
          <span>{role}</span>
          <button onClick={signOut}>Sign out</button>
        </div>
      </aside>
      <main className="ojt-admin-main">{children}</main>
    </div>
  );
}
