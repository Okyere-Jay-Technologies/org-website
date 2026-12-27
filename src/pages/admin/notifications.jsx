/**
 * Notification center (in-app alerts, mark read, announcements)
 * and scheduled reminders manager.
 */
import AdminLayout from "@/components/admin/AdminLayout";
import { hasPermission } from "@/lib/rbac";
import { requireAdminPage } from "@/lib/supabase/auth";
import { useCallback, useEffect, useState } from "react";

export default function NotificationsPage({ role, permissions = [] }) {
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const [reminders, setReminders] = useState([]);
  const [announcement, setAnnouncement] = useState({ title: "", body: "", target_role: "" });
  const [reminder, setReminder] = useState({ title: "", message: "", scheduled_for: "", channel: "both" });
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const canManage = hasPermission(permissions, "notifications.manage");
  const canCreate = hasPermission(permissions, "notifications.create") || canManage;

  const load = useCallback(async () => {
    const [nRes, rRes] = await Promise.all([fetch("/api/admin/notifications"), fetch("/api/admin/reminders")]);
    if (nRes.ok) {
      const nData = await nRes.json();
      setItems(nData.items ?? []);
      setUnread(nData.unreadCount ?? 0);
    }
    if (rRes.ok) setReminders(await rRes.json());
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function markRead(body) {
    const res = await fetch("/api/admin/notifications", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (res.ok) await load();
  }

  async function sendAnnouncement(e) {
    e.preventDefault();
    setError("");
    setNotice("");
    const res = await fetch("/api/admin/notifications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(announcement),
    });
    if (res.ok) {
      setNotice("Announcement posted.");
      setAnnouncement({ title: "", body: "", target_role: "" });
      await load();
    } else {
      const err = await res.json().catch(() => ({}));
      setError(err.error || "Could not post announcement.");
    }
  }

  async function addReminder(e) {
    e.preventDefault();
    setError("");
    setNotice("");
    const res = await fetch("/api/admin/reminders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(reminder),
    });
    if (res.ok) {
      setNotice("Reminder scheduled.");
      setReminder({ title: "", message: "", scheduled_for: "", channel: "both" });
      await load();
    } else {
      const err = await res.json().catch(() => ({}));
      setError(err.error || "Could not schedule reminder.");
    }
  }

  return (
    <AdminLayout role={role} permissions={permissions}>
      <div className="ojt-cms">
        <div className="ojt-cms__header">
          <h1 className="ojt-admin-h1">Notifications &amp; reminders <span className="ojt-cms-count">{unread} unread</span></h1>
          {unread > 0 && (
            <button type="button" className="ojt-cms-btn ojt-cms-btn--secondary" onClick={() => markRead({ markAll: true })}>
              Mark all read
            </button>
          )}
        </div>
        {notice && <p role="status" className="ojt-cms-success">{notice}</p>}
        {error && <p role="alert" className="ojt-form-error">{error}</p>}

        <div className="ojt-cms-grid-2">
          <section className="ojt-cms-panel">
            <h2 className="ojt-cms-h2">Recent notifications</h2>
            {items.length === 0 ? (
              <p className="ojt-empty">No notifications yet.</p>
            ) : (
              <ul className="ojt-cms-list">
                {items.map((n) => (
                  <li key={n.id} className={`ojt-notif${n.is_read ? "" : " is-unread"}`}>
                    <div>
                      <strong>{n.title}</strong>
                      <p className="ojt-capability__text">{n.body}</p>
                      <small>{n.type} &middot; {n.created_at ? new Date(n.created_at).toLocaleString() : ""}</small>
                    </div>
                    {!n.is_read && (
                      <button type="button" className="ojt-cms-btn ojt-cms-btn--secondary" onClick={() => markRead({ id: n.id })}>
                        Mark read
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <div className="ojt-cms-stack">
            {canCreate && (
              <form onSubmit={addReminder} className="ojt-cms-panel">
                <h2 className="ojt-cms-h2">Schedule reminder</h2>
                <div className="ojt-field">
                  <label htmlFor="rem-title" className="ojt-field__label">Title *</label>
                  <input id="rem-title" required value={reminder.title} onChange={(e) => setReminder({ ...reminder, title: e.target.value })} />
                </div>
                <div className="ojt-field">
                  <label htmlFor="rem-message" className="ojt-field__label">Message *</label>
                  <textarea id="rem-message" rows={3} required value={reminder.message} onChange={(e) => setReminder({ ...reminder, message: e.target.value })} />
                </div>
                <div className="ojt-field">
                  <label htmlFor="rem-when" className="ojt-field__label">Scheduled for *</label>
                  <input id="rem-when" type="datetime-local" required value={reminder.scheduled_for} onChange={(e) => setReminder({ ...reminder, scheduled_for: e.target.value })} />
                </div>
                <div className="ojt-field">
                  <label htmlFor="rem-channel" className="ojt-field__label">Channel</label>
                  <select id="rem-channel" value={reminder.channel} onChange={(e) => setReminder({ ...reminder, channel: e.target.value })}>
                    <option value="both">In-app + Email</option>
                    <option value="in_app">In-app only</option>
                    <option value="email">Email only</option>
                  </select>
                </div>
                <div className="ojt-cms-actions">
                  <button type="submit" className="ojt-cms-btn ojt-cms-btn--primary">Schedule reminder</button>
                </div>
              </form>
            )}

            {canManage && (
              <form onSubmit={sendAnnouncement} className="ojt-cms-panel">
                <h2 className="ojt-cms-h2">Post announcement</h2>
                <div className="ojt-field">
                  <label htmlFor="ann-title" className="ojt-field__label">Title *</label>
                  <input id="ann-title" required value={announcement.title} onChange={(e) => setAnnouncement({ ...announcement, title: e.target.value })} />
                </div>
                <div className="ojt-field">
                  <label htmlFor="ann-body" className="ojt-field__label">Message *</label>
                  <textarea id="ann-body" rows={3} required value={announcement.body} onChange={(e) => setAnnouncement({ ...announcement, body: e.target.value })} />
                </div>
                <div className="ojt-field">
                  <label htmlFor="ann-role" className="ojt-field__label">Target role (blank = all staff)</label>
                  <input id="ann-role" value={announcement.target_role} onChange={(e) => setAnnouncement({ ...announcement, target_role: e.target.value })} placeholder="hr, editor, admin..." />
                </div>
                <div className="ojt-cms-actions">
                  <button type="submit" className="ojt-cms-btn ojt-cms-btn--primary">Send announcement</button>
                </div>
              </form>
            )}
          </div>
        </div>

        <section className="ojt-cms-panel ojt-cms-panel--spaced">
          <h2 className="ojt-cms-h2">Scheduled reminders</h2>
          {reminders.length === 0 ? (
            <p className="ojt-empty">No reminders scheduled.</p>
          ) : (
            <div className="ojt-cms-table-wrap">
              <table className="ojt-cms-table">
                <thead>
                  <tr><th>Title</th><th>When</th><th>Channel</th><th>Status</th></tr>
                </thead>
                <tbody>
                  {reminders.map((r) => (
                    <tr key={r.id}>
                      <td>{r.title}</td>
                      <td>{r.scheduled_for ? new Date(r.scheduled_for).toLocaleString() : ""}</td>
                      <td>{r.channel}</td>
                      <td><span className={`ojt-status-pill ojt-status-pill--${r.status}`}>{r.status}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </AdminLayout>
  );
}

NotificationsPage.layout = "none";

export async function getServerSideProps({ req, res }) {
  return requireAdminPage(req, res, "notifications.view");
}
