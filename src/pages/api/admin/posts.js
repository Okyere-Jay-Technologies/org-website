/**
 * GET  /api/admin/posts       → list all
 * POST /api/admin/posts       → create
 * PUT  /api/admin/posts       → update (body must include id)
 * DELETE /api/admin/posts     → delete (body must include id)
 * Requires Admin or Editor role.
 */
import { ROLES, getAdminSession } from "@/lib/supabase/auth";
import { posts } from "@/lib/supabase/cms";

const ALLOWED = [ROLES.ADMIN, ROLES.EDITOR];

export default async function handler(req, res) {
  const session = await getAdminSession(req, res, ALLOWED);
  if (!session) return res.status(401).json({ error: "Unauthorized" });

  switch (req.method) {
    case "GET": {
      const { data, error } = await posts.list();
      return error ? res.status(500).json({ error: error.message }) : res.json(data);
    }
    case "POST": {
      const { data, error } = await posts.insert(req.body);
      return error ? res.status(400).json({ error: error.message }) : res.status(201).json(data);
    }
    case "PUT": {
      const { id, ...patch } = req.body;
      if (!id) return res.status(400).json({ error: "id required" });
      const { data, error } = await posts.update(id, patch);
      return error ? res.status(400).json({ error: error.message }) : res.json(data);
    }
    case "DELETE": {
      const { id } = req.body;
      if (!id) return res.status(400).json({ error: "id required" });
      const { error } = await posts.delete(id);
      return error ? res.status(400).json({ error: error.message }) : res.status(204).end();
    }
    default:
      res.setHeader("Allow", "GET,POST,PUT,DELETE");
      return res.status(405).json({ error: "Method not allowed" });
  }
}
