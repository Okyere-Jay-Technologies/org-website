/**
 * Supabase-backed content source implementing the same contract as fileSource.
 * Used automatically when Supabase environment variables are configured.
 *
 * Gracefully falls back to fileSource per entity if a table is empty or unreadable
 * (for example before initial seeding), so public pages stay intact.
 */
import { fileSource, resolveImage } from "./files.js";
import { teamLinksFromRow } from "../teamProfile.js";
import { TIMEOUTS, timeoutFetch } from "../timeoutFetch.js";

let _client = null;

async function getClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  if (!_client) {
    const { createClient } = await import("@supabase/supabase-js");
    // A slow database falls back to the bundled content instead of stalling the page.
    _client = createClient(url, key, {
      auth: { autoRefreshToken: false, persistSession: false },
      global: { fetch: timeoutFetch(TIMEOUTS.api) },
    });
  }
  return _client;
}

/** Resolves a CMS image URL or local registered path to { src, width, height, alt }. */
function cmsImage(url, alt = "", fallback = null) {
  if (!url) return fallback ? resolveImage(fallback) : null;
  if (typeof url === "string" && url.startsWith("/images/")) {
    try {
      return resolveImage(url);
    } catch {
      // Unregistered local path falls through to generic object.
    }
  }
  // Uploaded (Supabase storage) or external https images are served as they are: next/image only
  // optimizes hosts listed in next.config, and an unlisted host would otherwise crash the page.
  return { src: url, width: 1200, height: 800, alt: alt || "", unoptimized: /^https?:\/\//i.test(url) };
}

export function createSupabaseSource({ clientFactory = getClient, fallback = fileSource } = {}) {
  const query = async (table, orderBy = "created_at", ascending = false) => {
    const client = await clientFactory();
    if (!client) return null;
    try {
      const { data, error } = await client.from(table).select("*").order(orderBy, { ascending });
      if (error || !Array.isArray(data) || data.length === 0) return null;
      return data;
    } catch {
      return null;
    }
  };

  return {
    name: "supabase",
    async site() {
      const base = await fallback.site();
      const rows = await query("site_settings", "updated_at", false);
      if (!rows) return base;
      const patch = {};
      for (const row of rows) {
        if (row.key && row.value !== undefined) patch[row.key] = row.value;
      }
      return { ...base, ...patch };
    },
    async services() {
      const base = await fallback.services();
      const rows = await query("services", "sort_order", true);
      if (!rows) return base;
      const bySlug = new Map(base.map((s) => [s.slug, s]));
      return rows.map((row) => {
        const local = bySlug.get(row.slug) ?? {};
        return {
          ...local,
          slug: row.slug,
          title: row.title ?? local.title,
          shortTitle: row.short_title ?? local.shortTitle ?? null,
          summary: row.summary ?? local.summary ?? "",
          intro: row.intro ?? local.intro ?? "",
          capabilities: Array.isArray(row.capabilities) && row.capabilities.length ? row.capabilities : (local.capabilities ?? []),
          related: Array.isArray(row.related) && row.related.length ? row.related : (local.related ?? []),
          icon: row.icon ?? local.icon ?? "layers",
          // An image set in the admin wins over the bundled one.
          image: row.image_url ? cmsImage(row.image_url, row.title) : (local.image ?? null),
        };
      });
    },
    async industries() {
      return fallback.industries();
    },
    async projects() {
      const rows = await query("projects", "created_at", false);
      if (!rows) return fallback.projects();
      return rows.map((row) => ({
        slug: row.slug,
        title: row.title,
        service: row.service,
        summary: row.summary ?? "",
        scope: Array.isArray(row.scope) ? row.scope : [],
        sample: Boolean(row.sample),
        image: cmsImage(row.image_url, row.image_alt ?? row.title, "/images/projects/sample-cloud.webp"),
      }));
    },
    async team() {
      const rows = await query("team", "sort_order", true);
      if (!rows) return fallback.team();
      return rows.map((row) => ({
        slug: row.slug,
        name: row.name,
        role: row.role ?? "",
        bio: row.bio ?? "",
        placeholder: Boolean(row.placeholder),
        photo: row.photo_url ? cmsImage(row.photo_url, row.name) : null,
        ...teamLinksFromRow(row),
      }));
    },
    async partners() {
      const rows = await query("partners", "created_at", true);
      if (!rows) return fallback.partners();
      return rows.map((row) => ({
        id: row.id,
        name: row.name,
        type: row.type,
        url: row.website ?? null,
        // A real logo always shows; the placeholder flag only matters while there is none.
        placeholder: Boolean(row.placeholder) && !row.logo_url,
        logo: row.logo_url ? cmsImage(row.logo_url, row.name) : null,
      }));
    },
    async gallery() {
      const base = await fallback.gallery();
      const rows = await query("gallery", "created_at", false);
      if (!rows) return base;
      const items = rows.map((row) => ({
        id: row.id,
        category: row.category ?? "Projects",
        caption: row.caption ?? "",
        placeholder: Boolean(row.placeholder),
        image: cmsImage(row.image_url, row.alt ?? row.caption ?? ""),
      }));
      const categories = [...new Set([...base.categories, ...items.map((item) => item.category)])];
      return { items, categories };
    },
    async posts() {
      const rows = await query("posts", "created_at", false);
      if (!rows) return fallback.posts();
      return rows.map((row) => ({
        slug: row.slug,
        title: row.title,
        category: row.category ?? "Cloud",
        summary: row.summary ?? "",
        body: Array.isArray(row.body) ? row.body : [],
        sample: Boolean(row.sample),
        ...(row.author ? { author: row.author } : {}),
        ...(row.date ? { date: row.date } : {}),
        image: cmsImage(row.image_url, row.image_alt ?? row.title, "/images/projects/sample-cloud.webp"),
      }));
    },
    async roles() {
      const rows = await query("open_roles", "created_at", false);
      if (!rows) return fallback.roles();
      return rows
        // Hidden when switched off in the admin or past its closing date.
        .filter((row) => row.active !== false && !(row.closes_at && Date.parse(row.closes_at) < Date.now() - 86_400_000))
        .map((row) => ({
          slug: row.slug,
          title: row.title,
          dept: row.dept ?? "Engineering",
          type: row.type ?? "Full-time",
          location: row.location ?? "Accra, Ghana",
          summary: row.summary ?? "",
          body: Array.isArray(row.body) ? row.body : [],
          sample: Boolean(row.sample),
          postedAt: row.created_at ?? null,
          closesAt: row.closes_at ?? null,
        }));
    },
    async page(key) {
      if (key === "impact") {
        const base = await fallback.page("impact");
        const rows = await query("impact_figures", "sort_order", true);
        if (!rows) return base;
        return {
          ...base,
          cmsFigures: rows.map((row) => ({
            id: row.id,
            label: row.label,
            value: row.value,
            note: row.note ?? null,
            placeholder: Boolean(row.placeholder ?? true),
          })),
        };
      }
      return fallback.page(key);
    },
  };
}

export const supabaseSource = createSupabaseSource();
