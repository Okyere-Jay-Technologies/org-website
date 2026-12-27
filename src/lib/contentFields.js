/**
 * Validates and normalizes admin content payloads by field type, before they reach the database.
 * Forms send strings; this turns them into what the columns and the public site expect, and refuses
 * values that would break a page (an image on an unknown scheme, a malformed body block).
 *
 * Returns an error message, or null after normalizing `payload` in place. Only keys present in the
 * payload are checked, so partial updates work. Pure (no path aliases) so tests import it directly.
 */
const HTTPS = /^https:\/\/[^\s<>"]+$/i;
const SITE_PATH = /^\/[\w\-./]+$/;
const DATE = /^\d{4}-\d{2}-\d{2}([T ][\d:.]+(Z|[+-]\d{2}:?\d{2})?)?$/;
const BLOCK_TYPES = new Set(["p", "h2", "list", "steps", "quote"]);

const text = (v) => (v === undefined || v === null ? "" : String(v).trim());

export function isSafeImageUrl(value) {
  const v = text(value);
  // "//host/x" is protocol-relative (another site), not a site path.
  return v === "" || HTTPS.test(v) || (SITE_PATH.test(v) && !v.startsWith("//") && !v.includes(".."));
}

export function isSafeLinkUrl(value) {
  const v = text(value);
  return v === "" || HTTPS.test(v);
}

function toList(value) {
  const items = Array.isArray(value) ? value : String(value ?? "").split("\n");
  return items.map((item) => String(item ?? "").trim()).filter(Boolean);
}

function validBlocks(blocks) {
  if (!Array.isArray(blocks) || blocks.length > 200) return false;
  return blocks.every((b) => {
    if (!b || !BLOCK_TYPES.has(b.type)) return false;
    if (b.type === "list" || b.type === "steps") {
      return Array.isArray(b.items) && b.items.length > 0 && b.items.every((i) => typeof i === "string" && i.length <= 1000);
    }
    return typeof b.text === "string" && b.text.length > 0 && b.text.length <= 5000;
  });
}

/**
 * @param {object} payload  sanitized fields from the request (mutated)
 * @param {object} types    { image: [], link: [], int: [], date: [], bool: [], list: [], blocks: [], choice: { key: [allowed] } }
 */
export function normalizeContentPayload(payload, types = {}) {
  const has = (key) => Object.prototype.hasOwnProperty.call(payload, key);

  for (const key of types.image ?? []) {
    if (!has(key)) continue;
    if (!isSafeImageUrl(payload[key])) return `${key}: use an uploaded image, an https:// URL or a site path such as /images/name.webp`;
    payload[key] = text(payload[key]) || null;
  }
  for (const key of types.link ?? []) {
    if (!has(key)) continue;
    if (!isSafeLinkUrl(payload[key])) return `${key}: links must start with https://`;
    payload[key] = text(payload[key]) || null;
  }
  for (const key of types.int ?? []) {
    if (!has(key)) continue;
    const v = text(payload[key]);
    if (v === "") {
      payload[key] = null;
      continue;
    }
    const n = Number(v);
    if (!Number.isInteger(n) || n < 0 || n > 100000) return `${key}: enter a whole number of 0 or more`;
    payload[key] = n;
  }
  for (const key of types.date ?? []) {
    if (!has(key)) continue;
    const v = text(payload[key]);
    if (v && (!DATE.test(v) || Number.isNaN(Date.parse(v)))) return `${key}: enter a date as YYYY-MM-DD`;
    payload[key] = v || null;
  }
  for (const key of types.bool ?? []) {
    if (!has(key)) continue;
    payload[key] = payload[key] === true || payload[key] === "true" || payload[key] === "on" || payload[key] === 1;
  }
  for (const key of types.list ?? []) {
    if (!has(key)) continue;
    const items = toList(payload[key]);
    if (items.length > 50 || items.some((i) => i.length > 300)) return `${key}: up to 50 items of 300 characters each`;
    payload[key] = items;
  }
  for (const key of types.blocks ?? []) {
    if (!has(key)) continue;
    if (payload[key] === null || payload[key] === "") {
      payload[key] = [];
      continue;
    }
    if (!validBlocks(payload[key])) return `${key}: the body could not be read; check headings, lists and paragraphs`;
  }
  for (const [key, allowed] of Object.entries(types.choice ?? {})) {
    if (!has(key)) continue;
    const v = text(payload[key]);
    if (v && !allowed.includes(v)) return `${key}: choose one of ${allowed.join(", ")}`;
    payload[key] = v || null;
  }
  return null;
}
