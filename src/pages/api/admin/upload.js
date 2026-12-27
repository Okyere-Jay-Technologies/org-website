/**
 * POST /api/admin/upload
 * Stores an image in the public "media" bucket and returns its public URL, for image fields in the
 * admin (partner logos, team photos, project/post/service/gallery images).
 *
 * Body: { folder, data } where data is the file as base64. The type comes from the file's bytes
 * (PNG, JPEG, WebP, GIF, AVIF; never SVG), the name is generated, and files over 3 MB are refused.
 * Requires a content create or edit permission, except profile photos (folder "avatars"), which
 * any signed-in staff member may upload. Cross-site requests and write floods are refused by
 * requireApiPermission.
 */
import { randomBytes } from "node:crypto";
import { detectImageType, UPLOAD_FOLDERS } from "@/lib/imageType";
import { requireApiPermission } from "@/lib/supabase/auth";
import { logAudit } from "@/lib/supabase/cms";
import { getSupabaseAdminClient } from "@/lib/supabase/server";

// Vercel refuses request bodies over 4.5 MB; base64 adds a third, so 3 MB of image is the safe limit.
const MAX_BYTES = 3 * 1024 * 1024;

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }
  const ownPhoto = req.body?.folder === "avatars";
  const session = await requireApiPermission(req, res, ownPhoto ? "dashboard.view" : ["content.create", "content.edit"]);
  if (!session) return;

  const supabase = getSupabaseAdminClient();
  if (!supabase) return res.status(503).json({ error: "Storage is not configured." });

  const folder = UPLOAD_FOLDERS.includes(req.body?.folder) ? req.body.folder : "general";
  const data = typeof req.body?.data === "string" ? req.body.data.replace(/^data:[^,]*,/, "") : "";
  const bytes = Buffer.from(data, "base64");
  if (bytes.length === 0) return res.status(400).json({ error: "No file received." });
  if (bytes.length > MAX_BYTES) return res.status(413).json({ error: "Images must be 3 MB or smaller." });

  const type = detectImageType(bytes);
  if (!type) return res.status(415).json({ error: "Use a PNG, JPEG, WebP, GIF or AVIF image." });

  const path = `${folder}/${Date.now()}-${randomBytes(6).toString("hex")}.${type.ext}`;
  const { error } = await supabase.storage
    .from("media")
    .upload(path, bytes, { contentType: type.mime, upsert: false, cacheControl: "31536000" });
  if (error) {
    console.error("[upload] storage error", error.message);
    return res.status(500).json({ error: "Upload failed. Please try again." });
  }

  const { data: pub } = supabase.storage.from("media").getPublicUrl(path);
  await logAudit({ user: session.user, role: session.role, action: "upload", table: "media", recordId: path, summary: `${type.mime}, ${bytes.length} bytes` });
  return res.status(200).json({ url: pub.publicUrl, path, type: type.mime, bytes: bytes.length });
}

export const config = { api: { bodyParser: { sizeLimit: "4.5mb" } } };
