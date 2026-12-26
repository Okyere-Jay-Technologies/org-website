/**
 * GET /api/admin/audit -> list recent CMS audit log entries (Admin only).
 */
import { ROLES, getAdminSession } from "@/lib/supabase/auth";
import { auditLog } from "@/lib/supabase/cms";

export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Method not allowed" });
  }
  const session = await getAdminSession(req, res, [ROLES.ADMIN]);
  if (!session) return res.status(401).json({ error: "Unauthorized" });

  const { data, error } = await auditLog.list({ limit: 100 });
  return error ? res.status(500).json({ error: error.message }) : res.json(data);
}
