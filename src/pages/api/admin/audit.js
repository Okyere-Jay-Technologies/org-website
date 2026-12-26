/**
 * GET /api/admin/audit -> list immutable audit log entries (requires audit.view).
 */
import { requireApiPermission } from "@/lib/supabase/auth";
import { auditLog } from "@/lib/supabase/cms";

export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Method not allowed" });
  }
  const session = await requireApiPermission(req, res, "audit.view");
  if (!session) return;

  const { data, error } = await auditLog.list({ limit: 150 });
  return error ? res.status(500).json({ error: error.message }) : res.json(data);
}
