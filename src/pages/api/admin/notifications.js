/**
 * In-app notifications API: list user's notifications, mark read / all read,
 * and broadcast announcements (requires notifications.manage).
 */
import { createNotification } from "@/lib/notifications";
import { hasPermission } from "@/lib/rbac";
import { requireApiPermission } from "@/lib/supabase/auth";
import { logAudit } from "@/lib/supabase/cms";
import { getSupabaseAdminClient } from "@/lib/supabase/server";

export default async function handler(req, res) {
  const supabase = getSupabaseAdminClient();

  switch (req.method) {
    case "GET": {
      const session = await requireApiPermission(req, res, "notifications.view");
      if (!session) return;
      if (!supabase) return res.json({ items: [], unreadCount: 0 });

      const roleFilters = [...new Set([session.role, ...(session.roles ?? [])])].filter(Boolean);
      const orClause = [`user_id.eq.${session.user.id}`, ...roleFilters.map((r) => `target_role.eq.${r}`), "and(user_id.is.null,target_role.is.null)"].join(",");
      const { data, error } = await supabase
        .from("notifications")
        .select("*")
        .or(orClause)
        .order("created_at", { ascending: false })
        .limit(100);
      if (error) return res.status(500).json({ error: error.message });
      const items = data ?? [];
      return res.json({ items, unreadCount: items.filter((n) => !n.is_read).length });
    }
    case "PUT": {
      const session = await requireApiPermission(req, res, "notifications.view");
      if (!session) return;
      if (!supabase) return res.status(503).json({ error: "Supabase service role client is not configured." });
      const { id, markAll } = req.body ?? {};
      const now = new Date().toISOString();
      if (markAll) {
        await supabase.from("notifications").update({ is_read: true, read_at: now }).eq("user_id", session.user.id).eq("is_read", false);
        return res.json({ ok: true });
      }
      if (!id) return res.status(400).json({ error: "id required." });
      await supabase.from("notifications").update({ is_read: true, read_at: now }).eq("id", id);
      return res.json({ ok: true });
    }
    case "POST": {
      const session = await requireApiPermission(req, res, "notifications.manage");
      if (!session) return;
      if (!hasPermission(session.permissions, "notifications.manage")) {
        return res.status(403).json({ error: "Forbidden" });
      }
      const { title, body, target_role = null, link = "/admin/notifications" } = req.body ?? {};
      if (!title || !body) return res.status(400).json({ error: "title and body required." });
      const out = await createNotification({ targetRole: target_role || null, type: "announcement", title, body, link });
      await logAudit({ user: session.user, role: session.role, action: "announce", table: "notifications", summary: title });
      return res.status(201).json(out);
    }
    default:
      res.setHeader("Allow", "GET,PUT,POST");
      return res.status(405).json({ error: "Method not allowed" });
  }
}
