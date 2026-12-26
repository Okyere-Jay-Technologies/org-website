/**
 * GET    /api/admin/messages  -> list contact form submissions
 * PUT    /api/admin/messages  -> update status (new | reviewed | archived)
 * DELETE /api/admin/messages  -> delete submission
 * Requires Admin or Editor role.
 */
import { ROLES, getAdminSession } from "@/lib/supabase/auth";
import { contactMessages as repo, logAudit } from "@/lib/supabase/cms";

const ALLOWED = [ROLES.ADMIN, ROLES.EDITOR];

export default async function handler(req, res) {
  const session = await getAdminSession(req, res, ALLOWED);
  if (!session) return res.status(401).json({ error: "Unauthorized" });

  switch (req.method) {
    case "GET": {
      const { data, error } = await repo.list();
      return error ? res.status(500).json({ error: error.message }) : res.json(data);
    }
    case "PUT": {
      const { id, status } = req.body ?? {};
      if (!id) return res.status(400).json({ error: "id required" });
      if (!["new", "reviewed", "archived"].includes(status)) {
        return res.status(400).json({ error: "Invalid status" });
      }
      const { data, error } = await repo.update(id, { status });
      if (error) return res.status(400).json({ error: error.message });
      await logAudit({ user: session.user, role: session.role, action: "update", table: "contact_messages", recordId: id, summary: `Status -> ${status}` });
      return res.json(data);
    }
    case "DELETE": {
      const { id } = req.body ?? {};
      if (!id) return res.status(400).json({ error: "id required" });
      const { error } = await repo.delete(id);
      if (error) return res.status(400).json({ error: error.message });
      await logAudit({ user: session.user, role: session.role, action: "delete", table: "contact_messages", recordId: id });
      return res.status(204).end();
    }
    default:
      res.setHeader("Allow", "GET,PUT,DELETE");
      return res.status(405).json({ error: "Method not allowed" });
  }
}
