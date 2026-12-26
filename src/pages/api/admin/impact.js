import { ROLES, getAdminSession } from "@/lib/supabase/auth";
import { impact as repo, logAudit } from "@/lib/supabase/cms";

const ALLOWED = [ROLES.ADMIN, ROLES.EDITOR];

export default async function handler(req, res) {
  const session = await getAdminSession(req, res, ALLOWED);
  if (!session) return res.status(401).json({ error: "Unauthorized" });

  switch (req.method) {
    case "GET": {
      const { data, error } = await repo.list();
      return error ? res.status(500).json({ error: error.message }) : res.json(data);
    }
    case "POST": {
      const { data, error } = await repo.insert(req.body);
      if (error) return res.status(400).json({ error: error.message });
      await logAudit({ user: session.user, role: session.role, action: "create", table: "impact_figures", recordId: data?.id, summary: data?.label });
      return res.status(201).json(data);
    }
    case "PUT": {
      const { id, ...patch } = req.body ?? {};
      if (!id) return res.status(400).json({ error: "id required" });
      const { data, error } = await repo.update(id, patch);
      if (error) return res.status(400).json({ error: error.message });
      await logAudit({ user: session.user, role: session.role, action: "update", table: "impact_figures", recordId: id, summary: patch.label });
      return res.json(data);
    }
    case "DELETE": {
      const { id } = req.body ?? {};
      if (!id) return res.status(400).json({ error: "id required" });
      const { error } = await repo.delete(id);
      if (error) return res.status(400).json({ error: error.message });
      await logAudit({ user: session.user, role: session.role, action: "delete", table: "impact_figures", recordId: id });
      return res.status(204).end();
    }
    default:
      res.setHeader("Allow", "GET,POST,PUT,DELETE");
      return res.status(405).json({ error: "Method not allowed" });
  }
}
