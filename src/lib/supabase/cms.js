/**
 * CMS data layer for the admin area.
 * All functions use the service-role client (server only).
 * Returns { data, error } to match Supabase's own convention.
 *
 * Table structure (see docs/cms-schema.sql for the full schema):
 *   site_settings, services, projects, posts, team, partners, gallery,
 *   open_roles, applications, contact_messages, impact_figures, audit_log
 */
import { getSupabaseAdminClient } from "./server";

function db() {
  const client = getSupabaseAdminClient();
  if (!client) throw new Error("Supabase service role client is not configured.");
  return client;
}

// ── Generic helpers ────────────────────────────────────────────────────────────

export async function listRows(table, { orderBy = "created_at", ascending = false } = {}) {
  return db().from(table).select("*").order(orderBy, { ascending });
}

export async function getRow(table, id) {
  return db().from(table).select("*").eq("id", id).single();
}

export async function insertRow(table, row) {
  return db().from(table).insert(row).select().single();
}

export async function updateRow(table, id, patch) {
  return db().from(table).update(patch).eq("id", id).select().single();
}

export async function deleteRow(table, id) {
  return db().from(table).delete().eq("id", id);
}

/** Best-effort audit log entry. Never throws so primary mutations succeed. */
export async function logAudit({ user = null, role = null, action, table, recordId = null, summary = null }) {
  try {
    const client = getSupabaseAdminClient();
    if (!client) return;
    await client.from("audit_log").insert({
      actor_id: user?.id ?? null,
      actor_email: user?.email ?? null,
      actor_role: role ?? user?.user_metadata?.role ?? null,
      action,
      table_name: table,
      record_id: recordId ? String(recordId) : null,
      summary: summary ? String(summary).slice(0, 240) : null,
    });
  } catch {
    // Non-fatal: logging failure must not break admin operations.
  }
}

// ── Specific helpers ───────────────────────────────────────────────────────────

export const siteSettings = {
  list: () => listRows("site_settings", { orderBy: "key", ascending: true }),
  upsert: (key, value) =>
    db().from("site_settings").upsert({ key, value, updated_at: new Date().toISOString() }, { onConflict: "key" }).select().single(),
};

export const services = {
  list: () => listRows("services", { orderBy: "sort_order", ascending: true }),
  get: (id) => getRow("services", id),
  update: (id, patch) => updateRow("services", id, { ...patch, updated_at: new Date().toISOString() }),
};

export const projects = {
  list: () => listRows("projects"),
  get: (id) => getRow("projects", id),
  insert: (row) => insertRow("projects", row),
  update: (id, patch) => updateRow("projects", id, { ...patch, updated_at: new Date().toISOString() }),
  delete: (id) => deleteRow("projects", id),
};

export const posts = {
  list: () => listRows("posts"),
  get: (id) => getRow("posts", id),
  insert: (row) => insertRow("posts", row),
  update: (id, patch) => updateRow("posts", id, { ...patch, updated_at: new Date().toISOString() }),
  delete: (id) => deleteRow("posts", id),
};

export const team = {
  list: () => listRows("team", { orderBy: "sort_order", ascending: true }),
  get: (id) => getRow("team", id),
  insert: (row) => insertRow("team", row),
  update: (id, patch) => updateRow("team", id, { ...patch, updated_at: new Date().toISOString() }),
  delete: (id) => deleteRow("team", id),
};

export const partners = {
  list: () => listRows("partners"),
  get: (id) => getRow("partners", id),
  insert: (row) => insertRow("partners", row),
  update: (id, patch) => updateRow("partners", id, { ...patch, updated_at: new Date().toISOString() }),
  delete: (id) => deleteRow("partners", id),
};

export const gallery = {
  list: () => listRows("gallery"),
  get: (id) => getRow("gallery", id),
  insert: (row) => insertRow("gallery", row),
  update: (id, patch) => updateRow("gallery", id, { ...patch, updated_at: new Date().toISOString() }),
  delete: (id) => deleteRow("gallery", id),
};

export const openRoles = {
  list: () => listRows("open_roles"),
  get: (id) => getRow("open_roles", id),
  insert: (row) => insertRow("open_roles", row),
  update: (id, patch) => updateRow("open_roles", id, { ...patch, updated_at: new Date().toISOString() }),
  delete: (id) => deleteRow("open_roles", id),
};

export const applications = {
  list: () => listRows("applications"),
  get: (id) => getRow("applications", id),
  insert: (row) => insertRow("applications", row),
  updateStatus: (id, status) => updateRow("applications", id, { status, reviewed_at: new Date().toISOString() }),
  update: (id, patch) =>
    updateRow("applications", id, {
      ...patch,
      ...(patch.status ? { reviewed_at: new Date().toISOString() } : {}),
    }),
  delete: (id) => deleteRow("applications", id),
};

export const contactMessages = {
  list: () => listRows("contact_messages"),
  get: (id) => getRow("contact_messages", id),
  insert: (row) => insertRow("contact_messages", row),
  update: (id, patch) => updateRow("contact_messages", id, { ...patch, updated_at: new Date().toISOString() }),
  delete: (id) => deleteRow("contact_messages", id),
};

export const impact = {
  list: () => listRows("impact_figures", { orderBy: "sort_order", ascending: true }),
  insert: (row) => insertRow("impact_figures", row),
  update: (id, patch) => updateRow("impact_figures", id, { ...patch, updated_at: new Date().toISOString() }),
  delete: (id) => deleteRow("impact_figures", id),
};

export const auditLog = {
  list: ({ limit = 100 } = {}) => db().from("audit_log").select("*").order("created_at", { ascending: false }).limit(limit),
};
