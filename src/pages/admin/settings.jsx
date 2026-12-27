import Link from "next/link";
/**
 * Admin settings: staff user management (admin-only).
 * Lists users, invites new staff by email, updates roles and toggles account status.
 */
import AdminLayout from "@/components/admin/AdminLayout";
import { ROLES, requireAdminPage } from "@/lib/supabase/auth";
import { useCallback, useEffect, useState } from "react";

export default function AdminSettings({ role, permissions = [] }) {
  const [users, setUsers] = useState(null);
  const [email, setEmail] = useState("");
  const [newRole, setNewRole] = useState(ROLES.EDITOR);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/users");
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      setUsers(data);
      setError("");
    } else {
      setError(data.error || "Could not load staff accounts.");
      setUsers([]);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleInvite(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    const res = await fetch("/api/admin/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, role: newRole }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      setNotice(`Invitation sent to ${data.email}.`);
      setEmail("");
      await load();
    } else {
      setError(data.error || "Could not send invitation.");
    }
    setBusy(false);
  }

  async function handleUpdate(id, patch) {
    setError("");
    setNotice("");
    const res = await fetch("/api/admin/users", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, ...patch }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      setNotice("Account updated.");
      await load();
    } else {
      setError(data.error || "Could not update account.");
    }
  }

  return (
    <AdminLayout role={role} permissions={permissions}>
      <div className="ojt-cms">
        <h1 className="ojt-admin-h1">Settings &amp; staff</h1>

        <div className="ojt-cms-notice">
          <p>
            Roles: <strong>admin</strong> (full access), <strong>editor</strong> (content and messages),{" "}
            <strong>hr</strong> (careers and applications).
          </p>
        </div>

        <form onSubmit={handleInvite} className="ojt-contact-form" style={{ maxWidth: 520, margin: "24px 0" }}>
          <div className="ojt-field">
            <label htmlFor="invite-email" className="ojt-field__label">Invite staff by email</label>
            <input
              id="invite-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@okyerejayconsult.tech"
              disabled={busy}
            />
          </div>
          <div className="ojt-field">
            <label htmlFor="invite-role" className="ojt-field__label">Role</label>
            <select id="invite-role" value={newRole} onChange={(e) => setNewRole(e.target.value)} disabled={busy}>
              <option value={ROLES.EDITOR}>editor</option>
              <option value={ROLES.HR}>hr</option>
              <option value={ROLES.ADMIN}>admin</option>
            </select>
          </div>
          <button type="submit" disabled={busy} className="ojt-cms-btn ojt-cms-btn--primary">
            {busy ? "Sending…" : "Send invite"}
          </button>
        </form>

        {notice && <p role="status">{notice}</p>}
        {error && <p className="ojt-form-error" role="alert">{error}</p>}

        {users === null ? (
          <p>Loading…</p>
        ) : users.length === 0 ? (
          <p className="ojt-empty">No staff accounts found.</p>
        ) : (
          <div className="ojt-cms-table-wrap">
            <table className="ojt-cms-table">
              <thead>
                <tr>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td>{u.email}</td>
                    <td>
                      {Object.values(ROLES).includes(u.role) ? (
                        <select
                          className="ojt-cms-select"
                          aria-label={`Role for ${u.email}`}
                          value={u.role}
                          onChange={(e) => handleUpdate(u.id, { role: e.target.value })}
                        >
                          {Object.values(ROLES).map((r) => (
                            <option key={r} value={r}>{r}</option>
                          ))}
                        </select>
                      ) : (
                        // Roles this legacy screen cannot set (e.g. super_admin) are shown read-only, so a
                        // save here can never silently downgrade them. Staff management handles every role.
                        <span>
                          {u.role === "none" ? "No role" : u.role.replace(/_/g, " ")}{" "}
                          <Link href="/admin/staff" className="ojt-cms-link">Manage in Staff</Link>
                        </span>
                      )}
                    </td>
                    <td>{u.disabled ? "Disabled" : "Active"}</td>
                    <td>
                      <button
                        type="button"
                        className="ojt-cms-btn ojt-cms-btn--secondary"
                        onClick={() => handleUpdate(u.id, { disabled: !u.disabled })}
                      >
                        {u.disabled ? "Reactivate" : "Deactivate"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}

AdminSettings.layout = "none";

export async function getServerSideProps({ req, res }) {
  return requireAdminPage(req, res, ["settings.view", "users.view"]);
}
