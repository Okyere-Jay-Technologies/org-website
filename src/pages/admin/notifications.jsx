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
          <h1 className="ojt-admin-h1" style={{ marginBottom: 0 }}>Notifications &amp; reminders ({unread} unread)</h1>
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

          <div style={{ display: "grid", gap: 20 }}>
            {canCreate && (
              <form onSubmit={addReminder} className="ojt-cms-panel">
                <h2 className="ojt-cms-h2">Schedule reminder</h2>
                <div className="ojt-field">
                  <label className="ojt-field__label">Title *</label>
                  <input required value={reminder.title} onChange={(e) => setReminder({ ...reminder, title: e.target.value })} />
                </div>
                <div className="ojt-field">
                  <label className="ojt-field__label">Message *</label>
                  <textarea rows={3} required value={reminder.message} onChange={(e) => setReminder({ ...reminder, message: e.target.value })} />
                </div>
                <div className="ojt-field">
                  <label className="ojt-field__label">Scheduled for *</label>
                  <input type="datetime-local" required value={reminder.scheduled_for} onChange={(e) => setReminder({ ...reminder, scheduled_for: e.target.value })} />
                </div>
                <div className="ojt-field">
                  <label className="ojt-field__label">Channel</label>
                  <select value={reminder.channel} onChange={(e) => setReminder({ ...reminder, channel: e.target.value })}>
                    <option value="both">In-app + Email</option>
                    <option value="in_app">In-app only</option>
                    <option value="email">Email only</option>
                  </select>
                </div>
                <button type="submit" className="ojt-cms-btn ojt-cms-btn--primary">Schedule</button>
              </form>
            )}

            {canManage && (
              <form onSubmit={sendAnnouncement} className="ojt-cms-panel">
                <h2 className="ojt-cms-h2">Post announcement</h2>
                <div className="ojt-field">
                  <label className="ojt-field__label">Title *</label>
                  <input required value={announcement.title} onChange={(e) => setAnnouncement({ ...announcement, title: e.target.value })} />
                </div>
                <div className="ojt-field">
                  <label className="ojt-field__label">Message *</label>
                  <textarea rows={3} required value={announcement.body} onChange={(e) => setAnnouncement({ ...announcement, body: e.target.value })} />
                </div>
                <div className="ojt-field">
                  <label className="ojt-field__label">Target role (blank = all staff)</label>
                  <input value={announcement.target_role} onChange={(e) => setAnnouncement({ ...announcement, target_role: e.target.value })} placeholder="hr, editor, admin..." />
                </div>
                <button type="submit" className="ojt-cms-btn ojt-cms-btn--primary">Send announcement</button>
              </form>
            )}
          </div>
        </div>

        <section className="ojt-cms-panel" style={{ marginTop: 24 }}>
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
