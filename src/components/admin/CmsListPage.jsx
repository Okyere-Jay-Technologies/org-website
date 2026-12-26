/**
 * Generic CMS list+edit page.
 * Supports text, textarea, select and checkbox fields, surfaces server error messages,
 * and triggers best-effort on-demand ISR revalidation after mutations.
 */
import AdminLayout from "./AdminLayout";
import { useCallback, useEffect, useState } from "react";

const REVALIDATE_MAP = {
  "/api/admin/services": ["/", "/services"],
  "/api/admin/projects": ["/", "/projects"],
  "/api/admin/posts": ["/", "/blog"],
  "/api/admin/team": ["/about", "/leadership"],
  "/api/admin/partners": ["/", "/partners"],
  "/api/admin/gallery": ["/gallery"],
  "/api/admin/roles": ["/careers"],
  "/api/admin/impact": ["/impact"],
};

function EditForm({ item, fields, onSave, onCancel, canDelete, onDelete }) {
  const [values, setValues] = useState(item ? { ...item } : {});
  const [saving, setSaving] = useState(false);

  const set = (key, type) => (e) =>
    setValues((prev) => ({ ...prev, [key]: type === "checkbox" ? e.target.checked : e.target.value }));

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    await onSave(values);
    setSaving(false);
  }

  return (
    <div className="ojt-cms-modal" role="dialog" aria-modal="true">
      <div className="ojt-cms-modal__card">
        <h2>{item?.id ? "Edit" : "Create"}</h2>
        <form onSubmit={handleSave}>
          {fields.map((field) => (
            <div key={field.key} className="ojt-field">
              <label htmlFor={`field-${field.key}`} className="ojt-field__label">{field.label}</label>
              {field.type === "textarea" ? (
                <textarea id={`field-${field.key}`} rows={6} value={values[field.key] ?? ""} onChange={set(field.key)} />
              ) : field.type === "select" ? (
                <select id={`field-${field.key}`} value={values[field.key] ?? ""} onChange={set(field.key)}>
                  <option value="">Select…</option>
                  {(field.options ?? []).map((opt) => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
              ) : field.type === "checkbox" ? (
                <input id={`field-${field.key}`} type="checkbox" checked={Boolean(values[field.key])} onChange={set(field.key, "checkbox")} />
              ) : (
                <input id={`field-${field.key}`} type={field.type ?? "text"} value={values[field.key] ?? ""} onChange={set(field.key)} />
              )}
            </div>
          ))}
          <div className="ojt-cms-modal__actions">
            <button type="button" onClick={onCancel} className="ojt-cms-btn ojt-cms-btn--secondary">Cancel</button>
            {canDelete && item?.id && (
              <button type="button" onClick={() => onDelete(item.id)} className="ojt-cms-btn ojt-cms-btn--danger">Delete</button>
            )}
            <button type="submit" disabled={saving} className="ojt-cms-btn ojt-cms-btn--primary">
              {saving ? "Saving…" : "Save"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function CmsListPage({ title, apiPath, columns, editFields, canCreate, canDelete, role, permissions = [] }) {
  const [rows, setRows] = useState(null);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const res = await fetch(apiPath);
    const data = await res.json().catch(() => null);
    if (res.ok && Array.isArray(data)) {
      setRows(data);
      setError("");
    } else {
      setError(data?.error || "Could not load data.");
      setRows([]);
    }
  }, [apiPath]);

  useEffect(() => {
    load();
  }, [load]);

  async function revalidateAffected() {
    const paths = REVALIDATE_MAP[apiPath];
    if (!paths) return;
    await fetch("/api/revalidate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ paths }),
    }).catch(() => null);
  }

  async function handleSave(values) {
    const method = values.id ? "PUT" : "POST";
    const res = await fetch(apiPath, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });
    if (res.ok) {
      setEditing(null);
      await Promise.all([load(), revalidateAffected()]);
    } else {
      const data = await res.json().catch(() => ({}));
      setError(data?.error || "Save failed.");
    }
  }

  async function handleDelete(id) {
    if (!window.confirm("Delete this item?")) return;
    const res = await fetch(apiPath, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    if (res.ok) {
      setEditing(null);
      await Promise.all([load(), revalidateAffected()]);
    } else {
      const data = await res.json().catch(() => ({}));
      setError(data?.error || "Delete failed.");
    }
  }

  return (
    <AdminLayout role={role} permissions={permissions}>
      <div className="ojt-cms">
        <div className="ojt-cms__header">
          <h1 className="ojt-admin-h1">{title}</h1>
          {canCreate && (
            <button onClick={() => setEditing({})} className="ojt-cms-btn ojt-cms-btn--primary">+ Create</button>
          )}
        </div>
        {error && <p className="ojt-form-error" role="alert">{error}</p>}
        {rows === null ? (
          <p>Loading…</p>
        ) : rows.length === 0 ? (
          <p className="ojt-empty">No items yet.</p>
        ) : (
          <div className="ojt-cms-table-wrap">
            <table className="ojt-cms-table">
              <thead>
                <tr>{columns.map((col) => <th key={col.key}>{col.label}</th>)}<th></th></tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id ?? row.slug}>
                    {columns.map((col) => <td key={col.key}>{String(row[col.key] ?? "")}</td>)}
                    <td><button onClick={() => setEditing(row)} className="ojt-cms-btn ojt-cms-btn--secondary">Edit</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {editing !== null && (
          <EditForm
            item={editing === "new" ? {} : editing}
            fields={editFields}
            onSave={handleSave}
            onCancel={() => setEditing(null)}
            canDelete={canDelete}
            onDelete={handleDelete}
          />
        )}
      </div>
    </AdminLayout>
  );
}
