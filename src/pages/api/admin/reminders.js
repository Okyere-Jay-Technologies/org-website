/**
 * Scheduled reminders API: list, create, cancel.
 */
import { scheduleReminder } from "@/lib/notifications";
import { requireApiPermission } from "@/lib/supabase/auth";
import { logAudit, reminders as repo } from "@/lib/supabase/cms";
import { getSupabaseAdminClient } from "@/lib/supabase/server";

export default async function handler(req, res) {
  switch (req.method) {
    case "GET": {
      const session = await requireApiPermission(req, res, "notifications.view");
      if (!session) return;
      if (!getSupabaseAdminClient()) return res.json([]);
      const { data, error } = await repo.list();
      return error ? res.status(500).json({ error: error.message }) : res.json(data ?? []);
    }
    case "POST": {
      const session = await requireApiPermission(req, res, ["notifications.create", "notifications.manage"]);
      if (!session) return;
      const { title, message, scheduled_for, channel = "both" } = req.body ?? {};
      if (!title || !message || !scheduled_for) {
        return res.status(400).json({ error: "title, message and scheduled_for are required." });
      }
      const { data, error } = await scheduleReminder({
        userId: session.user.id,
        title,
        message,
        scheduledFor: scheduled_for,
        channel,
      });
      if (error) return res.status(400).json({ error: error.message });
      await logAudit({ user: session.user, role: session.role, action: "create", table: "reminders", recordId: data?.id, summary: title });
      return res.status(201).json(data);
    }
    case "PUT": {
      const session = await requireApiPermission(req, res, "notifications.manage");
      if (!session) return;
      const { id, status } = req.body ?? {};
      if (!id || !["pending", "cancelled"].includes(status)) {
        return res.status(400).json({ error: "id and valid status (pending|cancelled) required." });
      }
      const { data, error } = await repo.update(id, { status });
      if (error) return res.status(400).json({ error: error.message });
      return res.json(data);
    }
    default:
      res.setHeader("Allow", "GET,POST,PUT");
      return res.status(405).json({ error: "Method not allowed" });
  }
}
