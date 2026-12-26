/**
 * Email delivery logs & manual retry trigger API.
 */
import { processEmailRetries } from "@/lib/email/service";
import { requireApiPermission } from "@/lib/supabase/auth";
import { emailLogs, logAudit } from "@/lib/supabase/cms";
import { getSupabaseAdminClient } from "@/lib/supabase/server";

export default async function handler(req, res) {
  if (req.method === "GET") {
    const session = await requireApiPermission(req, res, "emails.view");
    if (!session) return;
    if (!getSupabaseAdminClient()) return res.json([]);
    const { data, error } = await emailLogs.list({ limit: 150 });
    if (error) return res.status(500).json({ error: error.message });
    // Never expose message bodies (kept briefly for pending retries) to the logs UI.
    const rows = (data ?? []).map((row) =>
      row?.metadata?.variables
        ? { ...row, metadata: { ...row.metadata, variables: { ...row.metadata.variables, message_body: undefined } } }
        : row,
    );
    return res.json(rows);
  }
  if (req.method === "POST") {
    const session = await requireApiPermission(req, res, "emails.manage");
    if (!session) return;
    const summary = await processEmailRetries({ limit: 25 });
    await logAudit({ user: session.user, role: session.role, action: "retry_emails", table: "email_logs", summary: JSON.stringify(summary) });
    return res.json({ ok: true, ...summary });
  }
  res.setHeader("Allow", "GET,POST");
  return res.status(405).json({ error: "Method not allowed" });
}
