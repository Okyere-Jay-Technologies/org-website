/**
 * Job applications review UI with status workflow, decision notes,
 * email status feedback, and signed short-lived CV downloads.
 */
import AdminLayout from "@/components/admin/AdminLayout";
import { requireAdminPage } from "@/lib/supabase/auth";
import { useCallback, useEffect, useState } from "react";

export default function ApplicationsPage({ role, permissions = [] }) {
  const [rows, setRows] = useState(null);
  const [editing, setEditing] = useState(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/applications");
    if (res.ok) setRows(await res.json());
    else {
      const err = await res.json().catch(() => ({}));
      setError(err.error || "Could not load applications.");
      setRows([]);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function downloadCv(id) {
    setError("");
    const res = await fetch(`/api/admin/applications?download=${encodeURIComponent(id)}`);
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.url) window.open(data.url, "_blank", "noopener,noreferrer");
    else setError(data.error || "CV download unavailable.");
  }

  async function saveDecision() {
    if (!editing) return;
    setError("");
    setNotice("");
    const res = await fetch("/api/admin/applications", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: editing.id, status: editing.status, decision_note: editing.decision_note ?? "" }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      setNotice(`Application updated to "${data.status}". Email status: ${data.emailStatus ?? "unchanged"}.`);
      setEditing(null);
      await load();
    } else {
      setError(data.error || "Could not update application.");
    }
  }

  return (
    <AdminLayout role={role} permissions={permissions}>
      <div className="ojt-cms">
        <h1 className="ojt-admin-h1">Job applications</h1>
        {notice && <p role="status" className="ojt-cms-success">{notice}</p>}
        {error && <p role="alert" className="ojt-form-error">{error}</p>}
        {rows === null ? (
          <p>Loading…</p>
        ) : rows.length === 0 ? (
          <p className="ojt-empty">No applications yet.</p>
        ) : (
          <div className="ojt-cms-table-wrap">
            <table className="ojt-cms-table">
              <thead>
                <tr><th>Ref</th><th>Applicant</th><th>Role</th><th>Status</th><th>CV</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id}>
                    <td>{row.reference ?? row.id.slice(0, 8)}</td>
                    <td><strong>{row.name}</strong><div><small>{row.email}</small></div></td>
                    <td>{row.role}</td>
                    <td><span className={`ojt-status-pill ojt-status-pill--${row.status}`}>{row.status}</span></td>
                    <td>
                      {row.cv_path ? (
                        <button type="button" className="ojt-cms-btn ojt-cms-btn--secondary" onClick={() => downloadCv(row.id)}>
                          Download
                        </button>
                      ) : "—"}
                    </td>
                    <td>
                      <button type="button" className="ojt-cms-btn ojt-cms-btn--secondary" onClick={() => setEditing({ ...row })}>
                        Review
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
              <h2>Review {editing.name}</h2>
              <p className="ojt-capability__text" style={{ marginBottom: 12 }}>
                <strong>Role:</strong> {editing.role} &middot; <strong>Ref:</strong> {editing.reference ?? editing.id.slice(0, 8)}
              </p>
              <p style={{ marginBottom: 16, whiteSpace: "pre-wrap" }}>{editing.cover}</p>
              <div className="ojt-field">
                <label className="ojt-field__label">Status</label>
                <select value={editing.status} onChange={(e) => setEditing({ ...editing, status: e.target.value })}>
                  <option value="new">new</option>
                  <option value="reviewed">reviewed</option>
                  <option value="shortlisted">shortlisted</option>
                  <option value="rejected">rejected</option>
                  <option value="archived">archived</option>
                </select>
              </div>
              <div className="ojt-field">
                <label className="ojt-field__label">Note sent to applicant on status change</label>
                <textarea rows={3} value={editing.decision_note ?? ""} onChange={(e) => setEditing({ ...editing, decision_note: e.target.value })} />
              </div>
              <div className="ojt-cms-modal__actions">
                <button type="button" className="ojt-cms-btn ojt-cms-btn--secondary" onClick={() => setEditing(null)}>Cancel</button>
                <button type="button" className="ojt-cms-btn ojt-cms-btn--primary" onClick={saveDecision}>Save decision</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}

ApplicationsPage.layout = "none";

export async function getServerSideProps({ req, res }) {
  return requireAdminPage(req, res, "applications.view");
}
