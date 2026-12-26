/**
 * Validation and mapping for leadership profile links (pure, no path aliases; unit-tested).
 */
export const TEAM_LINK_FIELDS = {
  linkedin_url: "linkedin",
  x_url: "x",
  github_url: "github",
  instagram_url: "instagram",
  website_url: "website",
};

const EMAIL = /^[^\s@<>"']+@[^\s@<>"']+\.[a-z]{2,}$/i;
const HTTPS_URL = /^https:\/\/[^\s"'<>]+$/i;

/** Returns an error message, or null when every provided field is acceptable. Mutates to trim. */
export function validateTeamPayload(payload) {
  for (const key of Object.keys(TEAM_LINK_FIELDS)) {
    if (payload[key] === undefined || payload[key] === null) continue;
    const value = String(payload[key]).trim();
    if (value && !HTTPS_URL.test(value)) return "Profile links must start with https://";
    payload[key] = value || null;
  }
  if (payload.photo_url !== undefined && payload.photo_url !== null) {
    const value = String(payload.photo_url).trim();
    if (value && !HTTPS_URL.test(value) && !/^\/[\w\-./]+$/.test(value)) return "Photo must be an https:// URL or a site path such as /images/team/name.webp";
    payload.photo_url = value || null;
  }
  if (payload.email !== undefined && payload.email !== null) {
    const value = String(payload.email).trim().toLowerCase();
    if (value && !EMAIL.test(value)) return "Enter a valid email address or leave it empty.";
    payload.email = value || null;
  }
  if (payload.sort_order !== undefined && payload.sort_order !== "") {
    const n = Number(payload.sort_order);
    if (!Number.isInteger(n) || n < 0 || n > 1000) return "Order must be a whole number from 0 to 1000.";
    payload.sort_order = n;
  }
  return null;
}

/** Database row -> { email, socials } for the public site. */
export function teamLinksFromRow(row) {
  return {
    email: row.email ?? "",
    socials: Object.fromEntries(Object.entries(TEAM_LINK_FIELDS).map(([column, key]) => [key, row[column] ?? ""])),
  };
}
