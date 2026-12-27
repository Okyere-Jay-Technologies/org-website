/**
 * GET / POST /api/cron/retention
 * Deletes job applications (and attached CVs in private storage) older than site.retentionDays,
 * and rate-limit counters older than a day.
 * Authenticated with `Authorization: Bearer <CRON_SECRET>`.
 */
import { site } from "@/data/site";
import { getCutoffIso, isAuthorizedCron } from "@/lib/infra";
import { getSupabaseAdminClient } from "@/lib/supabase/server";

export { getCutoffIso, isAuthorizedCron };

export default async function handler(req, res) {
  if (req.method !== "GET" && req.method !== "POST") {
    res.setHeader("Allow", "GET,POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  if (!isAuthorizedCron(req.headers.authorization)) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  const supabase = getSupabaseAdminClient();
  if (!supabase) {
    return res.status(503).json({ error: "Supabase service role client is not configured." });
  }

  // Rate-limit counters are only useful for their window (a day at most); drop stale ones.
  await supabase
    .from("rate_limits")
    .delete()
    .lt("window_start", getCutoffIso(1))
    .then(({ error }) => error && console.warn("[retention] rate_limits cleanup:", error.message))
    .catch(() => null);

  // Ended admin sessions are kept 30 days (who signed in from where), then dropped.
  await supabase
    .from("admin_sessions")
    .delete()
    .lt("expires_at", getCutoffIso(30))
    .then(({ error }) => error && console.warn("[retention] admin_sessions cleanup:", error.message))
    .catch(() => null);

  const cutoff = getCutoffIso(site.retentionDays);
  const { data: expired, error: listErr } = await supabase
    .from("applications")
    .select("id, cv_path")
    .lt("created_at", cutoff);

  if (listErr) return res.status(500).json({ error: listErr.message });
  if (!expired || expired.length === 0) {
    return res.status(200).json({ ok: true, deleted: 0, cutoff });
  }

  const cvPaths = expired.map((row) => row.cv_path).filter(Boolean);
  if (cvPaths.length > 0) {
    await supabase.storage.from("applications").remove(cvPaths).catch(() => null);
  }

  const ids = expired.map((row) => row.id);
  const { error: delErr } = await supabase.from("applications").delete().in("id", ids);
  if (delErr) return res.status(500).json({ error: delErr.message });

  return res.status(200).json({ ok: true, deleted: ids.length, removedFiles: cvPaths.length, cutoff });
}
