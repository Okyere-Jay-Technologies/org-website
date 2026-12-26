/**
 * Email delivery logs & manual retry trigger UI.
 */
import AdminLayout from "@/components/admin/AdminLayout";
import { requireAdminPage } from "@/lib/supabase/auth";
import { useCallback, useEffect, useState } from "react";

export default function EmailLogsPage({ role, permissions = [] }) {
  const [rows, setRows] = useState(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/email-logs");
    if (res.ok) setRows(await res.json());
    else {
      const err = await res.json().catch(() => ({}));
      setError(err.error || "Could not load email logs.");
      setRows([]);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function retryFailed() {
    setBusy(true);
    setError("");
    setNotice("");
    const res = await fetch("/api/admin/email-logs", { method: "POST" });
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      setNotice(`Retry run complete: ${data.processed ?? 0} processed, ${data.accepted ?? 0} accepted, ${data.failed ?? 0} failed.`);
      await load();
    } else {
      setError(data.error || "Retry failed.");
    }
    setBusy(false);
  }

  return (
    <AdminLayout role={role} permissions={permissions}>
      <div className="ojt-cms">
        <div className="ojt-cms__header">
          <h1 className="ojt-admin-h1" style={{ marginBottom: 0 }}>Email delivery logs</h1>
          <button type="button" disabled={busy} className="ojt-cms-btn ojt-cms-btn--secondary" onClick={retryFailed}>
            {busy ? "Retrying…" : "Process retry queue"}
          </button>
        </div>
        {notice && <p role="status" className="ojt-cms-success">{notice}</p>}
        {error && <p role="alert" className="ojt-form-error">{error}</p>}
        {rows === null ? (
          <p>Loading…</p>
        ) : rows.length === 0 ? (
          <p className="ojt-empty">No email logs recorded yet.</p>
        ) : (
          <div className="ojt-cms-table-wrap">
            <table className="ojt-cms-table">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Template</th>
                  <th>Reference</th>
                  <th>Recipient</th>
                  <th>Status</th>
                  <th>Attempts</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td>{r.created_at ? new Date(r.created_at).toLocaleString() : ""}</td>
                    <td>{r.template_key}</td>
                    <td>{r.reference ?? "—"}</td>
                    <td>{r.recipient}</td>
                    <td><span className={`ojt-status-pill ojt-status-pill--${r.status}`}>{r.status}</span></td>
                    <td>{r.attempts}</td>
                    <td>{r.error_message || r.provider_id || "—"}</td>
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

EmailLogsPage.layout = "none";

export async function getServerSideProps({ req, res }) {
  return requireAdminPage(req, res, "emails.view");
}
