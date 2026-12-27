/**
 * Job applications API with granular RBAC, signed CV downloads,
 * status-change emails to applicants, and audit logging.
 */
import { sendTemplatedEmail } from "@/lib/email/service";
import { hasPermission } from "@/lib/rbac";
import { requireApiPermission } from "@/lib/supabase/auth";
import { applications as repo, logAudit } from "@/lib/supabase/cms";
import { getSupabaseAdminClient } from "@/lib/supabase/server";

const ALLOWED_STATUSES = ["new", "reviewed", "shortlisted", "rejected", "archived"];

export default async function handler(req, res) {
  switch (req.method) {
    case "GET": {
      if (req.query?.download) {
        const session = await requireApiPermission(req, res, "applications.download");
        if (!session) return;
        const { data: app, error } = await repo.get(String(req.query.download));
        if (error || !app?.cv_path) return res.status(404).json({ error: "CV file not found." });
        const supabase = getSupabaseAdminClient();
        const { data: signed, error: signErr } = await supabase.storage
          .from("applications")
          .createSignedUrl(app.cv_path, 120);
        if (signErr) return res.status(500).json({ error: signErr.message });
        await logAudit({ user: session.user, role: session.role, action: "download", table: "applications", recordId: app.id, summary: app.cv_filename });
        return res.json({ url: signed.signedUrl, filename: app.cv_filename });
      }
      const session = await requireApiPermission(req, res, "applications.view");
      if (!session) return;
      const { data, error } = await repo.list();
      return error ? res.status(500).json({ error: error.message }) : res.json(data);
    }
    case "PUT": {
      const session = await requireApiPermission(req, res, ["applications.review", "applications.approve", "applications.reject"]);
      if (!session) return;
      const { id, status, decision_note } = req.body ?? {};
      if (!id) return res.status(400).json({ error: "id required" });
      if (status !== undefined && !ALLOWED_STATUSES.includes(status)) {
        return res.status(400).json({ error: "Invalid application status." });
      }
      if (status === "shortlisted" && !hasPermission(session.permissions, "applications.approve")) {
        return res.status(403).json({ error: "Forbidden: applications.approve permission required to shortlist." });
      }
      if (status === "rejected" && !hasPermission(session.permissions, "applications.reject")) {
        return res.status(403).json({ error: "Forbidden: applications.reject permission required to reject." });
      }

      const { data: previous } = await repo.get(id);
      const patch = {
        ...(status !== undefined ? { status } : {}),
        ...(decision_note !== undefined ? { decision_note: String(decision_note).slice(0, 1000) } : {}),
        updated_by: session.user.id,
      };
      const { data, error } = await repo.update(id, patch);
      if (error) return res.status(400).json({ error: error.message });

      await logAudit({
        user: session.user,
        role: session.role,
        action: "update",
        table: "applications",
        recordId: id,
        summary: status ? `${previous?.status ?? "unknown"} -> ${status}` : "note updated",
      });

      // Notify applicant when status genuinely changes.
      let emailStatus = null;
      if (status && status !== previous?.status && data?.email) {
        const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.okyerejayconsult.tech";
        const mail = await sendTemplatedEmail({
          templateKey: "application_status_update",
          to: data.email,
          reference: data.reference ?? null,
          idempotencyKey: `app-status-${id}-${status}`,
          variables: {
            user_name: data.name,
            user_email: data.email,
            job_title: data.role || "Open position",
            application_reference: data.reference || id.slice(0, 8),
            application_status: status,
            message_body: decision_note || "Thank you for your interest in OKYERE JAY TECHNOLOGIES.",
            action_url: `${siteUrl}/careers`,
          },
        }).catch(() => ({ status: "failed" }));
        emailStatus = mail.status;
      }

      return res.json({ ...data, emailStatus });
    }
    case "DELETE": {
      const session = await requireApiPermission(req, res, "applications.delete");
      if (!session) return;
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
