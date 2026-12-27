/**
 * Detects an image type from its first bytes, never from the file name or the browser's claim.
 * Only raster formats the site serves are accepted; SVG is refused because it can carry script.
 * Pure (no path aliases) so tests import it directly.
 */
export const IMAGE_TYPES = {
  png: "image/png",
  jpg: "image/jpeg",
  gif: "image/gif",
  webp: "image/webp",
  avif: "image/avif",
};

const ascii = (bytes, start, end) => String.fromCharCode(...bytes.slice(start, end));

/** Returns { ext, mime } or null. */
export function detectImageType(bytes) {
  if (!bytes || bytes.length < 12) return null;
  const b = bytes;
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return { ext: "png", mime: IMAGE_TYPES.png };
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { ext: "jpg", mime: IMAGE_TYPES.jpg };
  if (ascii(b, 0, 4) === "GIF8") return { ext: "gif", mime: IMAGE_TYPES.gif };
  if (ascii(b, 0, 4) === "RIFF" && ascii(b, 8, 12) === "WEBP") return { ext: "webp", mime: IMAGE_TYPES.webp };
  if (ascii(b, 4, 8) === "ftyp" && ["avif", "avis"].includes(ascii(b, 8, 12))) return { ext: "avif", mime: IMAGE_TYPES.avif };
  return null;
}

/** Upload folders the admin may write to (one per content section). */
export const UPLOAD_FOLDERS = ["partners", "team", "projects", "posts", "services", "gallery", "general", "avatars"];
