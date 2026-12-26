/**
 * Admin dashboard with permission-filtered module cards.
 */
import Link from "next/link";
import { useRouter } from "next/router";
import AdminLayout from "@/components/admin/AdminLayout";
import Icon from "@/components/ui/Icon";
import { hasAnyPermission } from "@/lib/rbac";
import { requireAdminPage } from "@/lib/supabase/auth";

const SECTIONS = [
  { href: "/admin/staff", icon: "graduation", title: "Staff management", desc: "Onboard staff, assign roles, overrides and account status.", perms: ["staff.view", "users.view"] },
  { href: "/admin/access-control", icon: "shield", title: "Roles & permissions", desc: "Configure RBAC roles and the granular permissions matrix.", perms: ["roles.view"] },
  { href: "/admin/services", icon: "layers", title: "Services", desc: "Edit service descriptions and capabilities.", perms: ["content.view"] },
  { href: "/admin/projects", icon: "target", title: "Projects", desc: "Add and edit project case studies.", perms: ["content.view"] },
  { href: "/admin/posts", icon: "book", title: "Blog posts", desc: "Write and publish articles.", perms: ["content.view"] },
  { href: "/admin/company", icon: "globe", title: "Company profile", desc: "Contact details, social links, footer, booking and legal details.", perms: ["content.view"] },
  { href: "/admin/team", icon: "graduation", title: "Team", desc: "Leadership profiles, bios, emails and social links.", perms: ["content.view"] },
  { href: "/admin/partners", icon: "handshake", title: "Partners", desc: "Manage partner and client logos.", perms: ["content.view"] },
  { href: "/admin/gallery", icon: "ai", title: "Gallery", desc: "Add and tag gallery images.", perms: ["content.view"] },
  { href: "/admin/impact", icon: "heart", title: "Impact figures", desc: "Update impact statistics.", perms: ["content.view"] },
  { href: "/admin/bookings", icon: "calendar", title: "Call bookings", desc: "Calls booked, rescheduled or cancelled through Cal.com.", perms: ["contacts.view"] },
  { href: "/admin/messages", icon: "mail", title: "Contact enquiries", desc: "Review contact form inquiries and references.", perms: ["contacts.view", "messages.view"] },
  { href: "/admin/roles", icon: "clock", title: "Job listings", desc: "Post and manage job vacancies.", perms: ["jobs.view"] },
  { href: "/admin/applications", icon: "mail", title: "Job applications", desc: "Review candidates, statuses and CVs.", perms: ["applications.view"] },
  { href: "/admin/email-templates", icon: "mail", title: "Email templates", desc: "Manage, preview and test branded emails.", perms: ["emails.view"] },
  { href: "/admin/email-logs", icon: "clock", title: "Email delivery logs", desc: "Inspect delivery statuses and retry queue.", perms: ["emails.view"] },
  { href: "/admin/notifications", icon: "target", title: "Notifications & reminders", desc: "Read alerts, announcements and scheduled reminders.", perms: ["notifications.view"] },
  { href: "/admin/audit", icon: "shield", title: "Audit logs", desc: "Immutable trail of security and admin actions.", perms: ["audit.view"] },
  { href: "/admin/profile", icon: "heart", title: "My profile & preferences", desc: "Account details, password, sessions and notifications.", perms: ["dashboard.view"] },
  { href: "/admin/settings", icon: "shield", title: "System settings", desc: "Centralized settings and staff overview.", perms: ["settings.view", "users.view"] },
];

export default function AdminDashboard({ role, permissions = [], userEmail }) {
  const router = useRouter();
  const denied = router.query?.denied === "1";
  const visible = permissions.length > 0 ? SECTIONS.filter((s) => hasAnyPermission(permissions, s.perms)) : SECTIONS;

  return (
    <AdminLayout role={role} permissions={permissions}>
      <div className="ojt-cms">
        <div className="ojt-cms__header">
          <div>
            <h1 className="ojt-admin-h1" style={{ marginBottom: 4 }}>Dashboard</h1>
            <p className="ojt-capability__text">Signed in as {userEmail || role} ({permissions.length} active permissions).</p>
          </div>
        </div>
        {denied && (
          <p className="ojt-form-error" role="alert" style={{ marginBottom: 20 }}>
            Access denied: your account does not have permission to open that module.
          </p>
        )}
        <ul className="ojt-admin-grid">
          {visible.map((section) => (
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
    </AdminLayout>
  );
}

AdminDashboard.layout = "none";

export async function getServerSideProps({ req, res }) {
  return requireAdminPage(req, res, "dashboard.view");
}
