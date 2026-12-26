/**
 * Company profile settings editable in Admin > Company profile and stored in `site_settings`
 * (one row per top-level key, value JSONB). The public site merges these over src/data/site.js.
 *
 * Pure module (no path aliases): shared by the API route and unit tests.
 * Every value is validated and normalised here; unknown keys and fields are rejected or dropped,
 * so the CMS can never write markup, scripts or non-https links into the site.
 */

const EMAIL = /^[^\s@<>"']+@[^\s@<>"']+\.[a-z]{2,}$/i;
const HTTPS_URL = /^https:\/\/[^\s"'<>]+$/i;
const CAL_LINK = /^[a-z0-9_-]+(\/[a-z0-9_-]+)?$/i;

export const SOCIAL_KEYS = ["linkedin", "x", "facebook", "instagram", "youtube", "tiktok", "github"];

const text = (value, max) => {
  if (value === undefined || value === null) return "";
  if (typeof value !== "string") throw new Error("must be text");
  const clean = value.replace(/[\u0000-\u001f\u007f]/g, " ").trim();
  if (clean.length > max) throw new Error(`must be at most ${max} characters`);
  if (/[<>]/.test(clean)) throw new Error("must not contain < or >");
  return clean;
};

const required = (value, label) => {
  if (!value) throw new Error(`${label} is required`);
  return value;
};

const email = (value, { optional = false } = {}) => {
  const clean = text(value, 254).toLowerCase();
  if (!clean && optional) return "";
  if (!EMAIL.test(clean)) throw new Error("must be a valid email address");
  return clean;
};

const httpsUrl = (value) => {
  const clean = text(value, 300);
  if (!clean) return "";
  if (!HTTPS_URL.test(clean)) throw new Error("must start with https://");
  try {
    new URL(clean);
  } catch {
    throw new Error("must be a valid URL");
  }
  return clean;
};

const field = (label, fn) => (value) => {
  try {
    return fn(value);
  } catch (error) {
    throw new Error(error.message.startsWith(label) ? error.message : `${label} ${error.message}`);
  }
};

/** key -> { label, normalize(value) => cleanValue } */
export const SETTINGS_SCHEMA = {
  tagline: { label: "Tagline", normalize: field("Tagline", (v) => required(text(v, 80), "Tagline")) },
  message: { label: "Short message", normalize: field("Short message", (v) => required(text(v, 240), "Short message")) },
  description: {
    label: "Company description",
    normalize: field("Company description", (v) => required(text(v, 400), "Company description")),
  },
  email: { label: "Main email", normalize: field("Main email", (v) => email(v)) },
  careersEmail: { label: "Careers email", normalize: field("Careers email", (v) => email(v)) },
  phone: {
    label: "Phone",
    normalize: field("Phone", (v) => {
      const display = required(text(v?.display, 40), "Phone");
      const digits = display.replace(/[^\d+]/g, "");
      if (!/^\+?\d{7,15}$/.test(digits)) throw new Error("must be a valid phone number, e.g. +233 59 151 8686");
      return { display, href: `tel:${digits}` };
    }),
  },
  whatsapp: {
    label: "WhatsApp number",
    normalize: field("WhatsApp number", (v) => {
      const digits = text(v, 20).replace(/\D/g, "");
      if (digits && !/^\d{8,15}$/.test(digits)) throw new Error("must be the full international number, e.g. 233591518686");
      return digits;
    }),
  },
  address: {
    label: "Address",
    normalize: field("Address", (v) => ({
      street: required(text(v?.street, 120), "Street"),
      city: required(text(v?.city, 60), "City"),
      country: required(text(v?.country, 60), "Country"),
      postalCode: text(v?.postalCode, 20),
    })),
  },
  hours: {
    label: "Office hours",
    normalize: field("Office hours", (v) => ({
      days: text(v?.days, 60),
      time: text(v?.time, 60),
      verified: Boolean(v?.verified) && Boolean(text(v?.days, 60)) && Boolean(text(v?.time, 60)),
    })),
  },
  socials: {
    label: "Social profiles",
    normalize: (v) =>
      Object.fromEntries(
        SOCIAL_KEYS.map((key) => {
          try {
            return [key, httpsUrl(v?.[key])];
          } catch (error) {
            throw new Error(`${key} link ${error.message}`);
          }
        }),
      ),
  },
  booking: {
    label: "Online booking",
    normalize: field("Online booking", (v) => {
      const calLink = text(v?.calLink, 80).replace(/^https:\/\/(app\.)?cal\.com\//i, "").replace(/\/+$/, "");
      const enabled = Boolean(v?.enabled);
      if (enabled && !CAL_LINK.test(calLink)) {
        throw new Error("needs a Cal.com link such as company/15min (from cal.com/company/15min)");
      }
      return {
        enabled,
        calLink,
        title: text(v?.title, 80) || "Book a call",
        text: text(v?.text, 240),
      };
    }),
  },
  legal: {
    label: "Legal details",
    normalize: field("Legal details", (v) => ({
      companyRegistration: text(v?.companyRegistration, 40),
      dataProtectionRegistration: text(v?.dataProtectionRegistration, 40),
      privacyEmail: email(v?.privacyEmail, { optional: true }),
    })),
  },
};

export const EDITABLE_SETTING_KEYS = Object.keys(SETTINGS_SCHEMA);

/** Returns { ok: true, value } or { ok: false, error }. */
export function normalizeSetting(key, value) {
  const spec = SETTINGS_SCHEMA[key];
  if (!spec) return { ok: false, error: "This setting cannot be edited." };
  try {
    return { ok: true, value: spec.normalize(value) };
  } catch (error) {
    return { ok: false, error: error.message };
  }
}

/** Current values for the editor: file defaults overlaid with stored rows (editable keys only). */
export function mergeSettings(defaults, rows = []) {
  const current = Object.fromEntries(EDITABLE_SETTING_KEYS.map((key) => [key, defaults?.[key] ?? null]));
  for (const row of rows) {
    if (row && EDITABLE_SETTING_KEYS.includes(row.key) && row.value !== undefined) current[row.key] = row.value;
  }
  return current;
}
