/**
 * POST /api/revalidate
 * On-demand ISR revalidation endpoint for CMS updates.
 * Requires a staff session with permission to change published content (content, jobs or settings).
 */
import { isValidRevalidatePath } from "@/lib/infra";
import { requireApiPermission } from "@/lib/supabase/auth";

export { isValidRevalidatePath };

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  // Permission-based (not a fixed role list), so super_admin and custom roles work too.
  const session = await requireApiPermission(req, res, [
    "content.create",
    "content.edit",
    "content.update",
    "content.delete",
    "content.publish",
    "content.unpublish",
    "jobs.create",
    "jobs.edit",
    "jobs.update",
    "jobs.delete",
    "jobs.publish",
    "jobs.unpublish",
    "settings.configure",
    "settings.manage",
  ]);
  if (!session) return;

  const input = Array.isArray(req.body?.paths) ? req.body.paths : req.body?.path ? [req.body.path] : ["/"];
  const paths = [...new Set(input.filter(isValidRevalidatePath))].slice(0, 20);
  if (paths.length === 0) {
    return res.status(400).json({ error: "At least one valid internal path is required." });
  }

  const results = [];
  for (const path of paths) {
    try {
      await res.revalidate(path);
      results.push({ path, revalidated: true });
    } catch (error) {
      results.push({ path, revalidated: false, error: error.message });
    }
  }

  return res.status(200).json({ ok: results.every((r) => r.revalidated), results });
}
