import { ROLES, getAdminSession } from "@/lib/supabase/auth";
import { applications as repo, logAudit } from "@/lib/supabase/cms";
import { getSupabaseAdminClient } from "@/lib/supabase/server";

const ALLOWED = [ROLES.ADMIN, ROLES.HR];

export default async function handler(req, res) {
  const session = await getAdminSession(req, res, ALLOWED);
  if (!session) return res.status(401).json({ error: "Unauthorized" });

  switch (req.method) {
    case "GET": {
      if (req.query?.download) {
        const { data: app, error } = await repo.get(String(req.query.download));
        if (error || !app?.cv_path) return res.status(404).json({ error: "CV file not found." });
        const supabase = getSupabaseAdminClient();
        const { data: signed, error: signErr } = await supabase.storage
          .from("applications")
          .createSignedUrl(app.cv_path, 120);
        if (signErr) return res.status(500).json({ error: signErr.message });
        return res.json({ url: signed.signedUrl, filename: app.cv_filename });
      }
      const { data, error } = await repo.list();
      return error ? res.status(500).json({ error: error.message }) : res.json(data);
    }
    case "PUT": {
      const { id, ...patch } = req.body ?? {};
      if (!id) return res.status(400).json({ error: "id required" });
      const { data, error } = await repo.update(id, patch);
      if (error) return res.status(400).json({ error: error.message });
      await logAudit({ user: session.user, role: session.role, action: "update", table: "applications", recordId: id, summary: patch.status ? `Status -> ${patch.status}` : null });
      return res.json(data);
    }
    case "DELETE": {
      const { id } = req.body ?? {};
      if (!id) return res.status(400).json({ error: "id required" });
      const { data: existing } = await repo.get(id);
      if (existing?.cv_path) {
        const supabase = getSupabaseAdminClient();
        if (supabase) await supabase.storage.from("applications").remove([existing.cv_path]).catch(() => null);
      }
      const { error } = await repo.delete(id);
      if (error) return res.status(400).json({ error: error.message });
      await logAudit({ user: session.user, role: session.role, action: "delete", table: "applications", recordId: id });
      return res.status(204).end();
    }
    default:
      res.setHeader("Allow", "GET,PUT,DELETE");
      return res.status(405).json({ error: "Method not allowed" });
  }
}
