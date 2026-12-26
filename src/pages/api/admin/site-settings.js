/**
 * GET /api/admin/site-settings  (content.view): current company profile values.
 * PUT /api/admin/site-settings  (content.edit): { key, value } for one editable setting.
 * Values are validated by src/lib/siteSettings.js and stored in site_settings.
 */
import { site as fileSite } from "@/data/site";
import { mergeSettings, normalizeSetting } from "@/lib/siteSettings";
import { requireApiPermission } from "@/lib/supabase/auth";
import { logAudit, siteSettings } from "@/lib/supabase/cms";

export default async function handler(req, res) {
  if (!["GET", "PUT"].includes(req.method)) {
    res.setHeader("Allow", "GET,PUT");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const session = await requireApiPermission(req, res, req.method === "GET" ? "content.view" : "content.edit");
  if (!session) return;

  if (req.method === "GET") {
    const { data, error } = await siteSettings.list();
    if (error) return res.status(500).json({ error: error.message });
    return res.json(mergeSettings(fileSite, data ?? []));
  }

  const key = typeof req.body?.key === "string" ? req.body.key : "";
  const result = normalizeSetting(key, req.body?.value);
  if (!result.ok) return res.status(400).json({ error: result.error });

  const { error } = await siteSettings.upsert(key, result.value);
  if (error) return res.status(400).json({ error: error.message });

  await logAudit({ user: session.user, role: session.role, action: "update", table: "site_settings", recordId: null, summary: key });
  return res.json({ key, value: result.value });
}
