/**
 * GET / POST /api/cron/jobs
 * Unified CRON_SECRET-authenticated background worker executing:
 *  1. Due reminders (in-app + email, respecting preferences and dedupe keys)
 *  2. Email delivery retry queue (exponential backoff)
 *  3. Application data retention cleanup
 */
import { site } from "@/data/site";
import { processEmailRetries } from "@/lib/email/service";
import { getCutoffIso, isAuthorizedCron } from "@/lib/infra";
import { processDueReminders } from "@/lib/notifications";
import { getSupabaseAdminClient } from "@/lib/supabase/server";

export default async function handler(req, res) {
  if (req.method !== "GET" && req.method !== "POST") {
    res.setHeader("Allow", "GET,POST");
    return res.status(405).json({ error: "Method not allowed" });
  }
  if (!isAuthorizedCron(req.headers.authorization)) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  const [reminders, emailRetries] = await Promise.all([
    processDueReminders({ limit: 25 }),
    processEmailRetries({ limit: 20 }),
  ]);

  let retention = { deleted: 0 };
  const supabase = getSupabaseAdminClient();
  if (supabase) {
    const cutoff = getCutoffIso(site.retentionDays);
    const { data: expired } = await supabase.from("applications").select("id, cv_path").lt("created_at", cutoff);
    if (expired?.length) {
      const paths = expired.map((r) => r.cv_path).filter(Boolean);
      if (paths.length) await supabase.storage.from("applications").remove(paths).catch(() => null);
      await supabase.from("applications").delete().in("id", expired.map((r) => r.id));
      retention = { deleted: expired.length, removedFiles: paths.length, cutoff };
    }
  }

  return res.status(200).json({ ok: true, reminders, emailRetries, retention });
}
