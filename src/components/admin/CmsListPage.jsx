/**
 * Generic CMS list + edit page.
 *
 * Field types (each field: { key, label, type, help?, required?, options?, folder?, placeholder? }):
 *   text, url, email, number, date, textarea, checkbox
 *   select  options: ["a", "b"] or [{ value, label }]
 *   image   URL box + upload to the media bucket (folder) + live preview
 *   list    one item per line <-> array of strings
 *   blocks  post / job body as plain text <-> body blocks (see src/lib/blocksText.js)
 *
 * Save and upload errors are shown inside the dialog, where the editor is looking, and mutations
 * trigger best-effort revalidation of the public pages that show the content.
 */
import AdminLayout from "./AdminLayout";
import { useCallback, useEffect, useRef, useState } from "react";
import { blocksToText, textToBlocks } from "@/lib/blocksText";

const REVALIDATE_MAP = {
  "/api/admin/services": ["/", "/services"],
  "/api/admin/projects": ["/", "/projects"],
  "/api/admin/posts": ["/", "/blog"],
  "/api/admin/team": ["/", "/about", "/leadership"],
  "/api/admin/partners": ["/", "/partners"],
  "/api/admin/gallery": ["/gallery"],
  "/api/admin/roles": ["/careers"],
  "/api/admin/impact": ["/impact"],
};

const MAX_UPLOAD_BYTES = 3 * 1024 * 1024;
const optionValue = (opt) => (typeof opt === "object" ? opt.value : opt);
const optionLabel = (opt) => (typeof opt === "object" ? opt.label : opt);

/** Row from the API -> values the form inputs can hold. */
function toFormValues(item, fields) {
  const values = { ...item };
  for (const f of fields) {
    const v = item?.[f.key];
    if (f.type === "list") values[f.key] = Array.isArray(v) ? v.join("\n") : (v ?? "");
    else if (f.type === "blocks") values[f.key] = blocksToText(v);
    else if (f.type === "date") values[f.key] = v ? String(v).slice(0, 10) : "";
    else if (f.type === "checkbox") values[f.key] = Boolean(v);
  }
  return values;
}

/** Form values -> request body: only the form's own fields (plus id), typed for the API. */
function toPayload(values, fields) {
  const body = values.id ? { id: values.id } : {};
  for (const f of fields) {
    const v = values[f.key];
    if (f.type === "list") body[f.key] = String(v ?? "").split("\n").map((s) => s.trim()).filter(Boolean);
    else if (f.type === "blocks") body[f.key] = textToBlocks(v);
    else if (f.type === "checkbox") body[f.key] = Boolean(v);
    else if (f.type === "number") body[f.key] = v === "" || v === undefined || v === null ? null : Number(v);
    else body[f.key] = typeof v === "string" ? v.trim() : (v ?? "");
  }
  return body;
}

function readAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

function ImageField({ field, value, onChange }) {
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const fileRef = useRef(null);
  const id = `field-${field.key}`;

  async function upload(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (file.size > MAX_UPLOAD_BYTES) {
      setStatus("That image is over 3 MB. Please resize or compress it first.");
      return;
    }
    setBusy(true);
    setStatus("Uploading…");
    try {
      const data = await readAsDataUrl(file);
      const res = await fetch("/api/admin/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ folder: field.folder ?? "general", data }),
        signal: AbortSignal.timeout(60_000),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Upload failed.");
      onChange(json.url);
      setStatus("Uploaded. Click Save to keep it.");
    } catch (err) {
      setStatus(err?.name === "TimeoutError" ? "The upload timed out. Please try again." : err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="ojt-cms-image">
      {value ? (
        // eslint-disable-next-line @next/next/no-img-element -- admin preview of any URL; next/image would need every host configured
        <img className="ojt-cms-image__preview" src={value} alt="" />
      ) : (
        <div className="ojt-cms-image__preview ojt-cms-image__preview--empty" aria-hidden="true">No image</div>
      )}
      <div className="ojt-cms-image__controls">
        <input id={id} type="text" inputMode="url" value={value ?? ""} placeholder="https://… or /images/…" onChange={(e) => onChange(e.target.value)} aria-describedby={`${id}-help`} />
        <div className="ojt-cms-image__buttons">
          <button type="button" className="ojt-cms-btn ojt-cms-btn--secondary" disabled={busy} onClick={() => fileRef.current?.click()}>
            {busy ? "Uploading…" : "Upload image"}
          </button>
          {value && (
            <button type="button" className="ojt-cms-link" onClick={() => onChange("")}>Remove</button>
          )}
        </div>
        <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/avif" hidden onChange={upload} />
        {status && <p className="ojt-cms-help" role="status">{status}</p>}
      </div>
    </div>
  );
}

function FieldInput({ field, value, onChange }) {
  const id = `field-${field.key}`;
  const common = { id, "aria-describedby": field.help ? `${id}-help` : undefined, required: field.required };
  switch (field.type) {
    case "textarea":
      return <textarea {...common} rows={field.rows ?? 5} value={value ?? ""} placeholder={field.placeholder} onChange={(e) => onChange(e.target.value)} />;
    case "list":
      return <textarea {...common} rows={field.rows ?? 5} value={value ?? ""} placeholder={field.placeholder ?? "One item per line"} onChange={(e) => onChange(e.target.value)} />;
    case "blocks":
      return (
        <textarea
          {...common}
          className="ojt-cms-blocks"
          rows={field.rows ?? 14}
          value={value ?? ""}
          placeholder={"## Heading\n\nA paragraph of text.\n\n- A bullet point\n- Another one\n\n1. A numbered step\n2. The next step\n\n> A quote"}
          onChange={(e) => onChange(e.target.value)}
        />
      );
    case "select":
      return (
        <select {...common} value={value ?? ""} onChange={(e) => onChange(e.target.value)}>
          <option value="">{field.required ? "Select…" : "None"}</option>
          {(field.options ?? []).map((opt) => (
            <option key={optionValue(opt)} value={optionValue(opt)}>{optionLabel(opt)}</option>
          ))}
          {value && !(field.options ?? []).some((opt) => optionValue(opt) === value) && <option value={value}>{value} (current)</option>}
        </select>
      );
    case "checkbox":
      return <input {...common} type="checkbox" checked={Boolean(value)} onChange={(e) => onChange(e.target.checked)} />;
    case "image":
      return <ImageField field={field} value={value} onChange={onChange} />;
    default:
      return <input {...common} type={field.type ?? "text"} value={value ?? ""} placeholder={field.placeholder} onChange={(e) => onChange(e.target.value)} />;
  }
}

function EditForm({ item, fields, onSave, onCancel, canDelete, onDelete, error }) {
  const [values, setValues] = useState(() => toFormValues(item ?? {}, fields));
  const [saving, setSaving] = useState(false);
  const errorRef = useRef(null);

  useEffect(() => {
    if (error) errorRef.current?.scrollIntoView({ block: "nearest" });
  }, [error]);

  useEffect(() => {
    const onKey = (event) => event.key === "Escape" && !saving && onCancel();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onCancel, saving]);

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    await onSave(toPayload(values, fields));
    setSaving(false);
  }

  return (
    <div className="ojt-cms-modal" role="dialog" aria-modal="true" aria-labelledby="cms-edit-title">
      <div className="ojt-cms-modal__card">
        <h2 id="cms-edit-title">{item?.id ? "Edit" : "Create"}</h2>
        <form onSubmit={handleSave} noValidate>
          {fields.map((field) => (
            <div key={field.key} className={`ojt-field${field.type === "checkbox" ? " ojt-field--checkbox" : ""}`}>
              <label htmlFor={`field-${field.key}`} className="ojt-field__label">
                {field.label}
                {field.required && <span aria-hidden="true"> *</span>}
              </label>
              <FieldInput field={field} value={values[field.key]} onChange={(v) => setValues((prev) => ({ ...prev, [field.key]: v }))} />
              {field.help && <p id={`field-${field.key}-help`} className="ojt-cms-help">{field.help}</p>}
            </div>
          ))}
          {error && <p ref={errorRef} className="ojt-form-error" role="alert">{error}</p>}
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

function Cell({ col, row }) {
  const v = row[col.key];
  if (col.type === "image") {
    // eslint-disable-next-line @next/next/no-img-element -- small admin thumbnail of any URL
    return v ? <img className="ojt-cms-thumb" src={v} alt="" loading="lazy" /> : <span className="ojt-cms-muted">None</span>;
  }
  if (col.type === "boolean") return v ? "Yes" : "No";
  if (Array.isArray(v)) return `${v.length} item${v.length === 1 ? "" : "s"}`;
  return String(v ?? "");
}

export default function CmsListPage({ title, intro, apiPath, columns, editFields, canCreate, canDelete, role, permissions = [] }) {
  const [rows, setRows] = useState(null);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");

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

  const closeEditor = useCallback(() => {
    setEditing(null);
    setFormError("");
  }, []);

  async function revalidateAffected() {
    const paths = REVALIDATE_MAP[apiPath];
    if (!paths) return;
    await fetch("/api/revalidate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ paths }),
    }).catch(() => null);
  }

  async function handleSave(payload) {
    setFormError("");
    const res = await fetch(apiPath, {
      method: payload.id ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }).catch(() => null);
    if (res?.ok) {
      closeEditor();
      await Promise.all([load(), revalidateAffected()]);
    } else {
      const data = await res?.json().catch(() => ({}));
      setFormError(data?.error || "Save failed. Check your connection and try again.");
    }
  }

  async function handleDelete(id) {
    if (!window.confirm("Delete this item? This cannot be undone.")) return;
    const res = await fetch(apiPath, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    }).catch(() => null);
    if (res?.ok) {
      closeEditor();
      await Promise.all([load(), revalidateAffected()]);
    } else {
      const data = await res?.json().catch(() => ({}));
      setFormError(data?.error || "Delete failed.");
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
        {intro && <p className="ojt-cms-intro">{intro}</p>}
        {error && <p className="ojt-form-error" role="alert">{error}</p>}
        {rows === null ? (
          <p>Loading…</p>
        ) : rows.length === 0 ? (
          <p className="ojt-empty">No items yet.</p>
        ) : (
          <div className="ojt-cms-table-wrap">
            <table className="ojt-cms-table">
              <thead>
                <tr>{columns.map((col) => <th key={col.key}>{col.label}</th>)}<th><span className="ojt-visually-hidden">Actions</span></th></tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id ?? row.slug}>
                    {columns.map((col) => <td key={col.key}><Cell col={col} row={row} /></td>)}
                    <td><button onClick={() => setEditing(row)} className="ojt-cms-btn ojt-cms-btn--secondary">Edit</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {editing !== null && (
          <EditForm
            key={editing.id ?? "new"}
            item={editing}
            fields={editFields}
            onSave={handleSave}
            onCancel={closeEditor}
            canDelete={canDelete}
            onDelete={handleDelete}
            error={formError}
          />
        )}
      </div>
    </AdminLayout>
  );
}
