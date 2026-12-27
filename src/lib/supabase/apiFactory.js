/**
 * Reusable CRUD API handler factory eliminating duplicated boilerplate across /api/admin/*.
 * Enforces:
 * - Granular RBAC permissions per HTTP method (401 vs 403)
 * - Strict field allowlisting (defends against mass assignment)
 * - Slug validation when a slug field is present
 * - Audit logging on every mutation
 * - Optional `fieldTypes` (see src/lib/contentFields.js): typed normalization of image, link,
 *   number, date, list and body fields before the write (400 on a bad value)
 * - Optional `validate(payload)` hook: return an error message to reject the write (400)
 */
import { normalizeContentPayload } from "@/lib/contentFields";
import { isValidSlug, sanitizeFields } from "@/lib/rbac";
import { requireApiPermission } from "./auth";
import { logAudit } from "./cms";

export function createAdminCrudHandler({
  repo,
  table,
  module: mod,
  allowedFields,
  requiredOnCreate = [],
  methods = ["GET", "POST", "PUT", "DELETE"],
  permissionMap,
  fieldTypes,
  validate,
}) {
  const perms = {
    GET: permissionMap?.GET ?? `${mod}.view`,
    POST: permissionMap?.POST ?? `${mod}.create`,
    PUT: permissionMap?.PUT ?? `${mod}.edit`,
    DELETE: permissionMap?.DELETE ?? `${mod}.delete`,
  };

  return async function handler(req, res) {
    if (!methods.includes(req.method)) {
      res.setHeader("Allow", methods.join(","));
      return res.status(405).json({ error: "Method not allowed" });
    }

    const session = await requireApiPermission(req, res, perms[req.method]);
    if (!session) return;

    switch (req.method) {
      case "GET": {
        const { data, error } = await repo.list();
        return error ? res.status(500).json({ error: error.message }) : res.json(data);
      }
      case "POST": {
        const payload = sanitizeFields(req.body, allowedFields);
        for (const reqKey of requiredOnCreate) {
          if (payload[reqKey] === undefined || String(payload[reqKey]).trim() === "") {
            return res.status(400).json({ error: `${reqKey} is required.` });
          }
        }
        if (payload.slug !== undefined && !isValidSlug(payload.slug)) {
          return res.status(400).json({ error: "Invalid slug format." });
        }
        const createError = normalizeContentPayload(payload, fieldTypes) ?? validate?.(payload);
        if (createError) return res.status(400).json({ error: createError });
        const { data, error } = await repo.insert(payload);
        if (error) return res.status(400).json({ error: error.message });
        await logAudit({
          user: session.user,
          role: session.role,
          action: "create",
          table,
          recordId: data?.id,
          summary: data?.title ?? data?.name ?? data?.label ?? data?.slug ?? null,
        });
        return res.status(201).json(data);
      }
      case "PUT": {
        const id = req.body?.id;
        if (!id) return res.status(400).json({ error: "id required" });
        const patch = sanitizeFields(req.body, allowedFields);
        if (Object.keys(patch).length === 0) {
          return res.status(400).json({ error: "No valid fields to update." });
        }
        if (patch.slug !== undefined && !isValidSlug(patch.slug)) {
          return res.status(400).json({ error: "Invalid slug format." });
        }
        const updateError = normalizeContentPayload(patch, fieldTypes) ?? validate?.(patch);
        if (updateError) return res.status(400).json({ error: updateError });
        const { data, error } = await repo.update(id, patch);
        if (error) return res.status(400).json({ error: error.message });
        await logAudit({
          user: session.user,
          role: session.role,
          action: "update",
          table,
          recordId: id,
          summary: patch.title ?? patch.name ?? patch.label ?? Object.keys(patch).join(","),
        });
        return res.json(data);
      }
      case "DELETE": {
        const id = req.body?.id;
        if (!id) return res.status(400).json({ error: "id required" });
        const { error } = await repo.delete(id);
        if (error) return res.status(400).json({ error: error.message });
        await logAudit({ user: session.user, role: session.role, action: "delete", table, recordId: id });
        return res.status(204).end();
      }
      default:
        return res.status(405).json({ error: "Method not allowed" });
    }
  };
}
