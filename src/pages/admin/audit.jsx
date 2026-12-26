import AdminLayout from "@/components/admin/AdminLayout";
import { requireAdminPage } from "@/lib/supabase/auth";
import { useEffect, useState } from "react";

export default function AdminAudit({ role, permissions = [] }) {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/admin/audit")
      .then(async (res) => {
        if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || "Could not load activity log.");
        return res.json();
      })
      .then(setRows)
      .catch((err) => setError(err.message));
  }, []);

  return (
    <AdminLayout role={role} permissions={permissions}>
      <div className="ojt-cms">
        <div className="ojt-cms__header">
          <h1 className="ojt-admin-h1">Activity log</h1>
        </div>
        {error && <p className="ojt-form-error" role="alert">{error}</p>}
        {rows === null && !error ? (
          <p>Loading…</p>
        ) : rows?.length === 0 ? (
          <p className="ojt-empty">No activity recorded yet.</p>
        ) : (
          <div className="ojt-cms-table-wrap">
            <table className="ojt-cms-table">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Actor</th>
                  <th>Role</th>
                  <th>Action</th>
                  <th>Table</th>
                  <th>Summary</th>
                </tr>
              </thead>
              <tbody>
                {(rows ?? []).map((row) => (
                  <tr key={row.id}>
                    <td>{row.created_at ? new Date(row.created_at).toLocaleString() : ""}</td>
                    <td>{row.actor_email ?? "system"}</td>
                    <td>{row.actor_role ?? ""}</td>
                    <td>{row.action}</td>
                    <td>{row.table_name}</td>
                    <td>{row.summary ?? row.record_id ?? ""}</td>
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

AdminAudit.layout = "none";

export async function getServerSideProps({ req, res }) {
  return requireAdminPage(req, res, "audit.view");
}
