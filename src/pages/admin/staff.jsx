/**
 * Comprehensive staff onboarding & lifecycle management UI.
 */
import AdminLayout from "@/components/admin/AdminLayout";
import { requireAdminPage } from "@/lib/supabase/auth";
import { useCallback, useEffect, useState } from "react";

export default function StaffPage({ role, permissions = [] }) {
  const [staff, setStaff] = useState(null);
  const [roles, setRoles] = useState([]);
  const [invite, setInvite] = useState({ email: "", full_name: "", job_title: "", department: "", role_slug: "viewer" });
  const [editing, setEditing] = useState(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const [sRes, rRes] = await Promise.all([fetch("/api/admin/staff"), fetch("/api/admin/rbac/roles")]);
    if (sRes.ok) {
      setStaff(await sRes.json());
      setError("");
    } else {
      const err = await sRes.json().catch(() => ({}));
      setError(err.error || "Could not load staff directory.");
      setStaff([]);
    }
    if (rRes.ok) setRoles(await rRes.json());
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleInvite(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    const res = await fetch("/api/admin/staff", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(invite),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      setNotice(`Invited ${data.email} with least-privilege role "${data.role_slug}".`);
      setInvite({ email: "", full_name: "", job_title: "", department: "", role_slug: "viewer" });
      await load();
    } else {
      setError(data.error || "Could not invite staff member.");
    }
    setBusy(false);
  }

  async function mutateStaff(payload, successMsg) {
    setError("");
    setNotice("");
    const res = await fetch("/api/admin/staff", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      setNotice(successMsg);
      setEditing(null);
      await load();
    } else {
      setError(data.error || "Action failed.");
    }
  }

  return (
    <AdminLayout role={role} permissions={permissions}>
      <div className="ojt-cms">
        <h1 className="ojt-admin-h1">Staff management</h1>

        <form onSubmit={handleInvite} className="ojt-cms-panel" style={{ marginBottom: 24 }}>
          <h2 className="ojt-cms-h2">Onboard new staff member</h2>
          <div className="ojt-admin-grid">
            <div className="ojt-field">
              <label htmlFor="s-email" className="ojt-field__label">Email *</label>
              <input id="s-email" type="email" required value={invite.email} onChange={(e) => setInvite({ ...invite, email: e.target.value })} />
            </div>
            <div className="ojt-field">
              <label htmlFor="s-name" className="ojt-field__label">Full name</label>
              <input id="s-name" value={invite.full_name} onChange={(e) => setInvite({ ...invite, full_name: e.target.value })} />
            </div>
            <div className="ojt-field">
              <label htmlFor="s-title" className="ojt-field__label">Job title</label>
              <input id="s-title" value={invite.job_title} onChange={(e) => setInvite({ ...invite, job_title: e.target.value })} />
            </div>
            <div className="ojt-field">
              <label htmlFor="s-dept" className="ojt-field__label">Department</label>
              <input id="s-dept" value={invite.department} onChange={(e) => setInvite({ ...invite, department: e.target.value })} />
            </div>
            <div className="ojt-field">
              <label htmlFor="s-role" className="ojt-field__label">Initial role (least privilege)</label>
              <select id="s-role" value={invite.role_slug} onChange={(e) => setInvite({ ...invite, role_slug: e.target.value })}>
                {(roles.length ? roles : [{ slug: "viewer", name: "Viewer" }, { slug: "editor", name: "Editor" }, { slug: "hr", name: "HR" }, { slug: "admin", name: "Admin" }]).map((r) => (
                  <option key={r.slug} value={r.slug}>{r.name}</option>
                ))}
              </select>
            </div>
          </div>
          <div style={{ marginTop: 16 }}>
            <button type="submit" disabled={busy} className="ojt-cms-btn ojt-cms-btn--primary">
              {busy ? "Inviting…" : "Send invitation"}
            </button>
          </div>
        </form>

        {notice && <p role="status" className="ojt-cms-success">{notice}</p>}
        {error && <p role="alert" className="ojt-form-error">{error}</p>}

        {staff === null ? (
          <p>Loading…</p>
        ) : staff.length === 0 ? (
          <p className="ojt-empty">No staff accounts found.</p>
        ) : (
          <div className="ojt-cms-table-wrap">
            <table className="ojt-cms-table">
              <thead>
                <tr>
                  <th>Name / Email</th>
                  <th>Department</th>
                  <th>Roles</th>
                  <th>Status</th>
                  <th>Last active</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {staff.map((member) => (
                  <tr key={member.id}>
                    <td>
                      <strong>{member.full_name || "—"}</strong>
                      <div><small>{member.email}</small></div>
                    </td>
                    <td>{member.department || "—"}</td>
                    <td>{(member.roles ?? []).map((r) => r.slug).join(", ") || "none"}</td>
                    <td><span className={`ojt-status-pill ojt-status-pill--${member.status}`}>{member.status}</span></td>
                    <td>{member.last_active_at ? new Date(member.last_active_at).toLocaleDateString() : "—"}</td>
                    <td>
                      <button type="button" className="ojt-cms-btn ojt-cms-btn--secondary" onClick={() => setEditing({ ...member, selectedRole: member.roles?.[0]?.slug ?? "viewer" })}>
                        Manage
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {editing && (
          <div className="ojt-cms-modal" role="dialog" aria-modal="true">
            <div className="ojt-cms-modal__card">
              <h2>Manage {editing.full_name || editing.email}</h2>
              <div className="ojt-field">
                <label className="ojt-field__label">Full name</label>
                <input value={editing.full_name ?? ""} onChange={(e) => setEditing({ ...editing, full_name: e.target.value })} />
              </div>
              <div className="ojt-field">
                <label className="ojt-field__label">Department</label>
                <input value={editing.department ?? ""} onChange={(e) => setEditing({ ...editing, department: e.target.value })} />
              </div>
              <div className="ojt-field">
                <label className="ojt-field__label">Job title</label>
                <input value={editing.job_title ?? ""} onChange={(e) => setEditing({ ...editing, job_title: e.target.value })} />
              </div>
              <div className="ojt-field">
                <label className="ojt-field__label">Primary role</label>
                <select value={editing.selectedRole} onChange={(e) => setEditing({ ...editing, selectedRole: e.target.value })}>
                  {roles.map((r) => <option key={r.slug} value={r.slug}>{r.name}</option>)}
                </select>
              </div>
              <div className="ojt-field">
                <label className="ojt-field__label">Account status</label>
                <select value={editing.status} onChange={(e) => setEditing({ ...editing, status: e.target.value })}>
                  <option value="active">active</option>
                  <option value="invited">invited</option>
                  <option value="suspended">suspended</option>
                  <option value="deactivated">deactivated</option>
                </select>
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8, margin: "12px 0" }}>
                <button type="button" className="ojt-cms-btn ojt-cms-btn--secondary" onClick={() => mutateStaff({ id: editing.id, action: "reset_password" }, "Password reset email sent.")}>
                  Send password reset
                </button>
                <button type="button" className="ojt-cms-btn ojt-cms-btn--secondary" onClick={() => mutateStaff({ id: editing.id, action: "revoke_sessions" }, "Active sessions revoked.")}>
                  Revoke sessions
                </button>
              </div>
              <div className="ojt-cms-modal__actions">
                <button type="button" className="ojt-cms-btn ojt-cms-btn--secondary" onClick={() => setEditing(null)}>Cancel</button>
                <button
                  type="button"
                  className="ojt-cms-btn ojt-cms-btn--primary"
                  onClick={() =>
                    mutateStaff(
                      {
                        id: editing.id,
                        full_name: editing.full_name,
                        department: editing.department,
                        job_title: editing.job_title,
                        status: editing.status,
                        role_slugs: [editing.selectedRole],
                      },
                      "Staff member updated.",
                    )
                  }
                >
                  Save changes
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}

StaffPage.layout = "none";

export async function getServerSideProps({ req, res }) {
  return requireAdminPage(req, res, ["staff.view", "users.view"]);
}
