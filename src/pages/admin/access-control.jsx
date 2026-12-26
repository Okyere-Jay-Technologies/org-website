/**
 * Granular RBAC Roles & Permissions Matrix management UI.
 */
import AdminLayout from "@/components/admin/AdminLayout";
import { requireAdminPage } from "@/lib/supabase/auth";
import { useCallback, useEffect, useState } from "react";

export default function AccessControlPage({ role, permissions = [] }) {
  const [modules, setModules] = useState([]);
  const [permDefs, setPermDefs] = useState([]);
  const [roles, setRoles] = useState([]);
  const [selected, setSelected] = useState(null);
  const [creating, setCreating] = useState(false);
  const [newRole, setNewRole] = useState({ name: "", description: "", permissions: [] });
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const [pRes, rRes] = await Promise.all([fetch("/api/admin/rbac/permissions"), fetch("/api/admin/rbac/roles")]);
    if (pRes.ok) {
      const pData = await pRes.json();
      setModules(pData.modules ?? []);
      setPermDefs(pData.permissions ?? []);
    }
    if (rRes.ok) {
      const rData = await rRes.json();
      setRoles(rData);
      setSelected((prev) => (prev ? rData.find((r) => r.id === prev.id) ?? rData[0] : rData[0] ?? null));
    } else {
      const err = await rRes.json().catch(() => ({}));
      setError(err.error || "Could not load RBAC roles.");
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function togglePerm(target, setTarget, key) {
    const current = new Set(target.permissions ?? []);
    if (current.has(key)) current.delete(key);
    else current.add(key);
    setTarget({ ...target, permissions: [...current].sort() });
  }

  async function saveSelected() {
    if (!selected) return;
    setSaving(true);
    setError("");
    setNotice("");
    const res = await fetch("/api/admin/rbac/roles", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: selected.id,
        name: selected.name,
        description: selected.description,
        is_active: selected.is_active !== false,
        permissions: selected.permissions ?? [],
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      setNotice(`Saved role "${selected.name}".`);
      await load();
    } else {
      setError(data.error || "Could not save role.");
    }
    setSaving(false);
  }

  async function createRole(e) {
    e.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    const res = await fetch("/api/admin/rbac/roles", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newRole),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      setNotice(`Created role "${data.name}".`);
      setCreating(false);
      setNewRole({ name: "", description: "", permissions: [] });
      await load();
    } else {
      setError(data.error || "Could not create role.");
    }
    setSaving(false);
  }

  function duplicateSelected() {
    if (!selected) return;
    setCreating(true);
    setNewRole({
      name: `${selected.name} Copy`,
      description: selected.description ?? "",
      permissions: [...(selected.permissions ?? [])],
    });
  }

  const permsByModule = modules.map((mod) => ({
    ...mod,
    items: permDefs.filter((p) => p.module === mod.key),
  }));

  return (
    <AdminLayout role={role} permissions={permissions}>
      <div className="ojt-cms">
        <div className="ojt-cms__header">
          <h1 className="ojt-admin-h1" style={{ marginBottom: 0 }}>Roles &amp; permissions</h1>
          <div style={{ display: "flex", gap: 8 }}>
            {selected && (
              <button type="button" className="ojt-cms-btn ojt-cms-btn--secondary" onClick={duplicateSelected}>
                Duplicate role
              </button>
            )}
            <button type="button" className="ojt-cms-btn ojt-cms-btn--primary" onClick={() => setCreating(true)}>
              + New role
            </button>
          </div>
        </div>

        {notice && <p role="status" className="ojt-cms-success">{notice}</p>}
        {error && <p role="alert" className="ojt-form-error">{error}</p>}

        <div className="ojt-cms-split">
          <aside className="ojt-cms-panel">
            <h2 className="ojt-cms-h2">Staff roles</h2>
            <ul className="ojt-cms-list">
              {roles.map((r) => (
                <li key={r.id}>
                  <button
                    type="button"
                    className={`ojt-cms-list__btn${selected?.id === r.id ? " is-active" : ""}`}
                    onClick={() => { setSelected(r); setCreating(false); }}
                  >
                    <strong>{r.name}</strong>
                    <small>{r.slug} &middot; {r.permissions?.length ?? 0} perms{r.is_active === false ? " (inactive)" : ""}</small>
                  </button>
                </li>
              ))}
            </ul>
          </aside>

          <section className="ojt-cms-panel">
            {creating ? (
              <form onSubmit={createRole}>
                <h2 className="ojt-cms-h2">Create custom role</h2>
                <div className="ojt-field">
                  <label htmlFor="new-role-name" className="ojt-field__label">Role name</label>
                  <input id="new-role-name" required value={newRole.name} onChange={(e) => setNewRole({ ...newRole, name: e.target.value })} />
                </div>
                <div className="ojt-field">
                  <label htmlFor="new-role-desc" className="ojt-field__label">Description</label>
                  <input id="new-role-desc" value={newRole.description} onChange={(e) => setNewRole({ ...newRole, description: e.target.value })} />
                </div>
                <div className="ojt-perm-grid">
                  {permsByModule.map((mod) => (
                    <fieldset key={mod.key} className="ojt-perm-group">
                      <legend>{mod.label}</legend>
                      {mod.items.map((perm) => (
                        <label key={perm.key} className="ojt-perm-item">
                          <input
                            type="checkbox"
                            checked={newRole.permissions.includes(perm.key)}
                            onChange={() => togglePerm(newRole, setNewRole, perm.key)}
                          />
                          <span>{perm.action}{perm.is_sensitive ? " *" : ""}</span>
                        </label>
                      ))}
                    </fieldset>
                  ))}
                </div>
                <div className="ojt-cms-modal__actions">
                  <button type="button" className="ojt-cms-btn ojt-cms-btn--secondary" onClick={() => setCreating(false)}>Cancel</button>
                  <button type="submit" disabled={saving} className="ojt-cms-btn ojt-cms-btn--primary">{saving ? "Creating…" : "Create role"}</button>
                </div>
              </form>
            ) : selected ? (
              <div>
                <div className="ojt-cms__header">
                  <div>
                    <h2 className="ojt-cms-h2">{selected.name}</h2>
                    <p className="ojt-capability__text">{selected.description}</p>
                  </div>
                  <label className="ojt-perm-item">
                    <input
                      type="checkbox"
                      checked={selected.is_active !== false}
                      onChange={(e) => setSelected({ ...selected, is_active: e.target.checked })}
                    />
                    <span>Active</span>
                  </label>
                </div>
                <div className="ojt-perm-grid">
                  {permsByModule.map((mod) => (
                    <fieldset key={mod.key} className="ojt-perm-group">
                      <legend>{mod.label}</legend>
                      {mod.items.map((perm) => (
                        <label key={perm.key} className="ojt-perm-item" title={perm.description}>
                          <input
                            type="checkbox"
                            checked={(selected.permissions ?? []).includes(perm.key)}
                            onChange={() => togglePerm(selected, setSelected, perm.key)}
                          />
                          <span>{perm.action}{perm.is_sensitive ? " *" : ""}</span>
                        </label>
                      ))}
                    </fieldset>
                  ))}
                </div>
                <p className="ojt-capability__text" style={{ marginTop: 12 }}>* Sensitive permission. Changes are audit-logged and enforced server-side.</p>
                <div className="ojt-cms-modal__actions">
                  <button type="button" disabled={saving} className="ojt-cms-btn ojt-cms-btn--primary" onClick={saveSelected}>
                    {saving ? "Saving…" : "Save permissions"}
                  </button>
                </div>
              </div>
            ) : (
              <p className="ojt-empty">Select a role to view its permissions.</p>
            )}
          </section>
        </div>
      </div>
    </AdminLayout>
  );
}

AccessControlPage.layout = "none";

export async function getServerSideProps({ req, res }) {
  return requireAdminPage(req, res, "roles.view");
}
