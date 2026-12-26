/**
 * POST /api/revalidate
 * On-demand ISR revalidation endpoint for CMS updates.
 * Requires an authenticated Admin, Editor or HR session.
 */
import { isValidRevalidatePath } from "@/lib/infra";
import { ROLES, getAdminSession } from "@/lib/supabase/auth";

export { isValidRevalidatePath };

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const session = await getAdminSession(req, res, [ROLES.ADMIN, ROLES.EDITOR, ROLES.HR]);
  if (!session) return res.status(401).json({ error: "Unauthorized" });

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
