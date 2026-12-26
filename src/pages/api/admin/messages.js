/**
 * Contact enquiries API with granular RBAC and audit logging.
 */
import { requireApiPermission } from "@/lib/supabase/auth";
import { contactMessages as repo, logAudit } from "@/lib/supabase/cms";

export default async function handler(req, res) {
  switch (req.method) {
    case "GET": {
      const session = await requireApiPermission(req, res, ["contacts.view", "messages.view"]);
      if (!session) return;
      const { data, error } = await repo.list();
      return error ? res.status(500).json({ error: error.message }) : res.json(data);
    }
    case "PUT": {
      const session = await requireApiPermission(req, res, ["contacts.review", "contacts.edit"]);
      if (!session) return;
      const { id, status } = req.body ?? {};
      if (!id) return res.status(400).json({ error: "id required" });
      if (!["new", "reviewed", "archived"].includes(status)) {
        return res.status(400).json({ error: "Invalid status" });
      }
      const { data, error } = await repo.update(id, { status, reviewed_by: session.user.id });
      if (error) return res.status(400).json({ error: error.message });
      await logAudit({ user: session.user, role: session.role, action: "update", table: "contact_messages", recordId: id, summary: `Status -> ${status}` });
      return res.json(data);
    }
    case "DELETE": {
      const session = await requireApiPermission(req, res, "contacts.delete");
      if (!session) return;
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
