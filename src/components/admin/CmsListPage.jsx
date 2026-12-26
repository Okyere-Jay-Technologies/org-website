/**
 * Generic CMS list+edit page.
 * Props:
 *   title        string   - page heading
 *   apiPath      string   - e.g. "/api/admin/posts"
 *   columns      Array<{ key, label }> - which fields to show in the table
 *   editFields   Array<{ key, label, type? }> - fields shown in the edit form
 *   canCreate    boolean  - show Create button
 *   canDelete    boolean  - show Delete button
 *   role         string   - current user role (for display)
 */
import AdminLayout from "./AdminLayout";
import { useEffect, useState } from "react";

function EditForm({ item, fields, onSave, onCancel, canDelete, onDelete }) {
  const [values, setValues] = useState(item ? { ...item } : {});
  const [saving, setSaving] = useState(false);

  const set = (key) => (e) => setValues((prev) => ({ ...prev, [key]: e.target.value }));

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    await onSave(values);
    setSaving(false);
  }

  return (
    <div className="ojt-cms-modal">
      <div className="ojt-cms-modal__card">
        <h2>{item?.id ? "Edit" : "Create"}</h2>
        <form onSubmit={handleSave}>
          {fields.map((field) => (
            <div key={field.key} className="ojt-field">
              <label htmlFor={`field-${field.key}`} className="ojt-field__label">{field.label}</label>
              {field.type === "textarea" ? (
                <textarea id={`field-${field.key}`} rows={6} value={values[field.key] ?? ""} onChange={set(field.key)} />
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

export default function CmsListPage({ title, apiPath, columns, editFields, canCreate, canDelete, role }) {
  const [rows, setRows] = useState(null);
  const [editing, setEditing] = useState(null); // null | row object | "new"
  const [error, setError] = useState("");

  async function load() {
    const res = await fetch(apiPath);
    if (res.ok) setRows(await res.json());
    else setError("Could not load data.");
  }

  useEffect(() => { load(); }, [apiPath]);

  async function handleSave(values) {
    const method = values.id ? "PUT" : "POST";
    const res = await fetch(apiPath, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(values) });
    if (res.ok) { setEditing(null); load(); }
    else setError("Save failed.");
  }

  async function handleDelete(id) {
    if (!window.confirm("Delete this item?")) return;
    const res = await fetch(apiPath, { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) });
    if (res.ok) { setEditing(null); load(); }
    else setError("Delete failed.");
  }

  return (
    <AdminLayout role={role}>
      <div className="ojt-cms">
        <div className="ojt-cms__header">
          <h1 className="ojt-admin-h1">{title}</h1>
          {canCreate && (
            <button onClick={() => setEditing({})} className="ojt-cms-btn ojt-cms-btn--primary">+ Create</button>
          )}
        </div>
        {error && <p className="ojt-form-error">{error}</p>}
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
