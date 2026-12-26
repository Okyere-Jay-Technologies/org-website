/**
 * Shared shell for admin CMS pages.
 * Renders a minimal authenticated shell (sidebar nav, main area).
 * Pages set `Component.layout = "none"` to escape the site layout and use this instead.
 */
import Link from "next/link";
import { useRouter } from "next/router";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

const NAV = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/services", label: "Services" },
  { href: "/admin/projects", label: "Projects" },
  { href: "/admin/posts", label: "Blog posts" },
  { href: "/admin/team", label: "Team" },
  { href: "/admin/partners", label: "Partners" },
  { href: "/admin/gallery", label: "Gallery" },
  { href: "/admin/roles", label: "Open roles" },
  { href: "/admin/applications", label: "Applications" },
  { href: "/admin/impact", label: "Impact" },
  { href: "/admin/settings", label: "Settings" },
];

export default function AdminLayout({ children, role }) {
  const router = useRouter();
  const supabase = getSupabaseBrowserClient();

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
            {NAV.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className={router.pathname === item.href ? "is-active" : ""}>{item.label}</Link>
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
