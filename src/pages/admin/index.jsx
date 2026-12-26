/**
 * Admin dashboard. Protected by requireAdminSession.
 * Shows navigation to each CMS section based on role.
 */
import Link from "next/link";
import Icon from "@/components/ui/Icon";
import { ROLES, requireAdminSession } from "@/lib/supabase/auth";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

const SECTIONS = [
  { href: "/admin/services", icon: "layers", title: "Services", desc: "Edit service descriptions and capabilities.", roles: [ROLES.ADMIN, ROLES.EDITOR] },
  { href: "/admin/projects", icon: "target", title: "Projects", desc: "Add and edit project case studies.", roles: [ROLES.ADMIN, ROLES.EDITOR] },
  { href: "/admin/posts", icon: "book", title: "Blog posts", desc: "Write and publish articles.", roles: [ROLES.ADMIN, ROLES.EDITOR] },
  { href: "/admin/team", icon: "graduation", title: "Team", desc: "Update leadership profiles and bios.", roles: [ROLES.ADMIN, ROLES.EDITOR] },
  { href: "/admin/partners", icon: "handshake", title: "Partners", desc: "Manage partner and client logos.", roles: [ROLES.ADMIN, ROLES.EDITOR] },
  { href: "/admin/gallery", icon: "ai", title: "Gallery", desc: "Add and tag gallery images.", roles: [ROLES.ADMIN, ROLES.EDITOR] },
  { href: "/admin/roles", icon: "clock", title: "Open roles", desc: "Post and manage job vacancies.", roles: [ROLES.ADMIN, ROLES.HR] },
  { href: "/admin/applications", icon: "mail", title: "Applications", desc: "Review job applications.", roles: [ROLES.ADMIN, ROLES.HR] },
  { href: "/admin/impact", icon: "heart", title: "Impact figures", desc: "Update impact statistics.", roles: [ROLES.ADMIN, ROLES.EDITOR] },
  { href: "/admin/messages", icon: "mail", title: "Messages", desc: "Review contact form inquiries.", roles: [ROLES.ADMIN, ROLES.EDITOR] },
  { href: "/admin/audit", icon: "clock", title: "Activity log", desc: "Review recent CMS changes.", roles: [ROLES.ADMIN] },
  { href: "/admin/settings", icon: "shield", title: "Settings", desc: "Site settings and user management.", roles: [ROLES.ADMIN] },
];

export default function AdminDashboard({ role }) {
  const supabase = getSupabaseBrowserClient();
  const sections = SECTIONS.filter((s) => s.roles.includes(role));

  async function handleSignOut() {
    if (supabase) await supabase.auth.signOut();
    window.location.href = "/admin/login";
  }

  return (
    <main className="ojt-admin">
      <header className="ojt-admin-header">
        <span className="ojt-admin-header__title">OKYERE JAY Admin</span>
        <span className="ojt-admin-header__role">{role}</span>
        <button className="ojt-admin-header__signout" onClick={handleSignOut}>Sign out</button>
      </header>
      <div className="ojt-admin-body">
        <h1 className="ojt-admin-h1">Dashboard</h1>
        <ul className="ojt-admin-grid">
          {sections.map((section) => (
            <li key={section.href}>
              <Link href={section.href} className="ojt-card ojt-admin-card">
                <span className="ojt-capability__icon"><Icon name={section.icon} size={22} /></span>
                <strong>{section.title}</strong>
                <p className="ojt-capability__text">{section.desc}</p>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}

AdminDashboard.layout = "none";

export async function getServerSideProps({ req, res }) {
  const redirect = await requireAdminSession(req, res, [ROLES.ADMIN, ROLES.EDITOR, ROLES.HR]);
  if (redirect) return redirect;
  // We don't re-fetch the session here (requireAdminSession already checked it).
  // Role is passed as a prop for the UI.
  const { getAdminSession } = await import("@/lib/supabase/auth");
  const session = await getAdminSession(req, res);
  return { props: { role: session?.role ?? null } };
}
