/**
 * Admin dashboard: greeting, live numbers, what needs attention (next calls, newest enquiries),
 * quick actions and compact shortcuts. Everything is filtered by the user's permissions and the
 * numbers are counted on the server (only for modules the user may see).
 */
import Link from "next/link";
import { useRouter } from "next/router";
import AdminLayout from "@/components/admin/AdminLayout";
import AdminNavIcon from "@/components/admin/AdminNavIcon";
import { hasAnyPermission } from "@/lib/rbac";
import { requireAdminPage } from "@/lib/supabase/auth";

const SHORTCUTS = [
  { href: "/admin/company", icon: "building", title: "Company profile", perms: ["content.view"] },
  { href: "/admin/services", icon: "layers", title: "Services", perms: ["content.view"] },
  { href: "/admin/projects", icon: "folder", title: "Projects", perms: ["content.view"] },
  { href: "/admin/posts", icon: "pen", title: "Blog posts", perms: ["content.view"] },
  { href: "/admin/roles", icon: "clipboard", title: "Job listings", perms: ["jobs.view"] },
  { href: "/admin/team", icon: "users", title: "Team", perms: ["content.view"] },
  { href: "/admin/partners", icon: "handshake", title: "Partners", perms: ["content.view"] },
  { href: "/admin/gallery", icon: "image", title: "Gallery", perms: ["content.view"] },
  { href: "/admin/impact", icon: "heart", title: "Impact", perms: ["content.view"] },
  { href: "/admin/staff", icon: "userCog", title: "Staff", perms: ["staff.view", "users.view"] },
  { href: "/admin/access-control", icon: "lock", title: "Roles & permissions", perms: ["roles.view"] },
  { href: "/admin/email-templates", icon: "template", title: "Email templates", perms: ["emails.view"] },
  { href: "/admin/email-logs", icon: "list", title: "Email logs", perms: ["emails.view"] },
  { href: "/admin/audit", icon: "shield", title: "Audit logs", perms: ["audit.view"] },
  { href: "/admin/settings", icon: "settings", title: "Settings", perms: ["settings.view", "users.view"] },
];

const ACTIONS = [
  { href: "/admin/messages?compose=1", icon: "send", label: "New email", perms: ["contacts.reply", "contacts.edit"] },
  { href: "/admin/bookings?book=1", icon: "calendar", label: "Book a call", perms: ["contacts.reply", "contacts.edit"] },
  { href: "/admin/posts", icon: "pen", label: "Write a post", perms: ["content.edit", "content.publish"] },
  { href: "/admin/roles", icon: "clipboard", label: "Post a job", perms: ["jobs.edit", "jobs.publish"] },
  { href: "/admin/newsletter", icon: "bell", label: "Send an alert", perms: ["newsletter.send"] },
];

const timeFmt = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Accra" });
const dayFmt = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "Africa/Accra" });

function greeting(hour) {
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export default function AdminDashboard({ role, permissions = [], userEmail, firstName = "", stats = {}, calls = [], enquiries = [], dateLabel = "", hello = "Welcome back" }) {
  const router = useRouter();
  const denied = router.query?.denied === "1";
  const can = (perms) => permissions.length === 0 || hasAnyPermission(permissions, perms);

  const tiles = [
    { key: "enquiries", label: "New enquiries", href: "/admin/messages", icon: "inbox" },
    { key: "calls", label: "Upcoming calls", href: "/admin/bookings", icon: "calendar" },
    { key: "applications", label: "New applications", href: "/admin/applications", icon: "briefcase" },
    { key: "subscribers", label: "Subscribers", href: "/admin/newsletter", icon: "send" },
  ].filter((t) => typeof stats[t.key] === "number");
  const actions = ACTIONS.filter((a) => can(a.perms));
  const shortcuts = SHORTCUTS.filter((s) => can(s.perms));

  return (
    <AdminLayout role={role} permissions={permissions}>
      <div className="ojt-dash">
        <section className="ojt-dash__hero">
          <div>
            <p className="ojt-dash__date">{dateLabel}</p>
            <h1 className="ojt-dash__title">{hello}{firstName ? `, ${firstName}` : ""}</h1>
            <p className="ojt-dash__sub">
              {stats.enquiries || stats.calls
                ? `${stats.enquiries ?? 0} new ${stats.enquiries === 1 ? "enquiry" : "enquiries"} and ${stats.calls ?? 0} upcoming ${stats.calls === 1 ? "call" : "calls"}.`
                : `You're all caught up. Signed in as ${userEmail || role}.`}
            </p>
          </div>
          {actions.length > 0 && (
            <div className="ojt-dash__actions">
              {actions.map((a) => (
                <Link key={a.href} href={a.href} className="ojt-dash__action">
                  <AdminNavIcon name={a.icon} size={16} />
                  {a.label}
                </Link>
              ))}
            </div>
          )}
        </section>

        {denied && <p className="ojt-form-error" role="alert">Access denied: your account does not have permission to open that module.</p>}

        {tiles.length > 0 && (
          <ul className="ojt-dash__stats">
            {tiles.map((t) => (
              <li key={t.key}>
                <Link href={t.href} className={`ojt-dash__stat${t.key !== "subscribers" && stats[t.key] > 0 ? " is-hot" : ""}`}>
                  <span className="ojt-dash__stat-icon"><AdminNavIcon name={t.icon} size={18} /></span>
                  <span className="ojt-dash__stat-num">{stats[t.key]}</span>
                  <span className="ojt-dash__stat-label">{t.label}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}

        {(typeof stats.calls === "number" || typeof stats.enquiries === "number") && (
          <div className="ojt-dash__panels">
            {typeof stats.calls === "number" && (
              <section className="ojt-dash__panel">
                <header><h2>Next calls</h2><Link href="/admin/bookings">All bookings →</Link></header>
                {calls.length === 0 ? (
                  <p className="ojt-dash__empty">No calls booked yet.</p>
                ) : (
                  <ul>
                    {calls.map((c) => (
                      <li key={c.id}>
                        <span className="ojt-dash__when">{c.when}</span>
                        <span className="ojt-dash__who">{c.attendee_name || "Guest"}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            )}
            {typeof stats.enquiries === "number" && (
              <section className="ojt-dash__panel">
                <header><h2>Latest enquiries</h2><Link href="/admin/messages">All enquiries →</Link></header>
                {enquiries.length === 0 ? (
                  <p className="ojt-dash__empty">No enquiries yet.</p>
                ) : (
                  <ul>
                    {enquiries.map((m) => (
                      <li key={m.id}>
                        <span className="ojt-dash__who">{m.name}{m.status === "new" && <span className="ojt-dash__dot" aria-label="new" />}</span>
                        <span className="ojt-dash__what">{m.subject || "No subject"}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            )}
          </div>
        )}

        {shortcuts.length > 0 && (
          <section>
            <h2 className="ojt-dash__h2">Manage</h2>
            <ul className="ojt-dash__shortcuts">
              {shortcuts.map((s) => (
                <li key={s.href}>
                  <Link href={s.href} className="ojt-dash__shortcut">
                    <AdminNavIcon name={s.icon} size={18} />
                    <span>{s.title}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </AdminLayout>
  );
}

AdminDashboard.layout = "none";

export async function getServerSideProps({ req, res }) {
  const result = await requireAdminPage(req, res, "dashboard.view");
  if (!result.props) return result;
  const { getSupabaseAdminClient } = await import("@/lib/supabase/server");
  const db = getSupabaseAdminClient();
  const perms = result.props.permissions ?? [];
  const can = (list) => hasAnyPermission(perms, list);
  const nowIso = new Date().toISOString();
  const count = async (table, apply) => {
    const { count: n, error } = await apply(db.from(table).select("id", { count: "exact", head: true }));
    return error ? null : n ?? 0;
  };
  const stats = {};
  let calls = [];
  let enquiries = [];
  let firstName = "";
  if (db) {
    const jobs = [];
    if (can(["contacts.view", "messages.view"])) {
      jobs.push(count("contact_messages", (q) => q.eq("status", "new")).then((n) => n !== null && (stats.enquiries = n)));
      jobs.push(db.from("contact_messages").select("id, name, subject, status").order("created_at", { ascending: false }).limit(4).then(({ data }) => (enquiries = data ?? [])));
    }
    if (can(["contacts.view"])) {
      jobs.push(count("bookings", (q) => q.eq("status", "confirmed").gte("start_time", nowIso)).then((n) => n !== null && (stats.calls = n)));
      jobs.push(db.from("bookings").select("id, attendee_name, start_time").eq("status", "confirmed").gte("start_time", nowIso).order("start_time").limit(4).then(({ data }) => (calls = data ?? [])));
    }
    if (can(["applications.view"])) jobs.push(count("applications", (q) => q.eq("status", "new")).then((n) => n !== null && (stats.applications = n)));
    if (can(["newsletter.view"])) jobs.push(count("newsletter_subscribers", (q) => q.eq("status", "active")).then((n) => n !== null && (stats.subscribers = n)));
    jobs.push(db.from("staff_profiles").select("full_name").eq("email", result.props.userEmail).maybeSingle().then(({ data }) => (firstName = String(data?.full_name ?? "").split(" ")[0] ?? "")));
    await Promise.all(jobs.map((j) => Promise.resolve(j).catch(() => null)));
  }
  // Dates are formatted here only, so the server and browser never disagree (their date libraries differ).
  const now = new Date();
  const hour = Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hourCycle: "h23", timeZone: "Africa/Accra" }).format(now));
  calls = calls.map((c) => ({ ...c, when: timeFmt.format(new Date(c.start_time)) }));
  return {
    ...result,
    props: { ...result.props, stats, calls, enquiries, firstName: firstName.slice(0, 40), dateLabel: dayFmt.format(now), hello: greeting(hour) },
  };
}
