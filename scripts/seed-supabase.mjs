#!/usr/bin/env node
/**
 * Seeds Supabase tables from src/data/*.js (idempotent upserts).
 *
 * Usage:
 *   node scripts/seed-supabase.mjs --dry-run   # validate payload without credentials
 *   node scripts/seed-supabase.mjs             # push to Supabase (requires env vars)
 */
import { createClient } from "@supabase/supabase-js";
import { roles } from "../src/data/careers.js";
import { gallery } from "../src/data/gallery.js";
import { impact } from "../src/data/impact.js";
import { IMAGE_ALT } from "../src/data/images.js";
import { partners } from "../src/data/partners.js";
import { posts } from "../src/data/posts.js";
import { projects } from "../src/data/projects.js";
import { serviceImage, services } from "../src/data/services.js";
import { team } from "../src/data/team.js";

const dryRun = process.argv.includes("--dry-run");

const slugify = (value) =>
  String(value)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

const payload = {
  services: services.map((s, index) => ({
    slug: s.slug,
    title: s.title,
    short_title: s.shortTitle ?? null,
    icon: s.icon,
    summary: s.summary,
    intro: s.intro,
    capabilities: s.capabilities,
    related: s.related,
    image_url: serviceImage(s.slug),
    sort_order: index,
  })),
  projects: projects.map((p) => ({
    slug: p.slug,
    title: p.title,
    service: p.service,
    image_url: p.image,
    image_alt: IMAGE_ALT[p.image] ?? p.title,
    summary: p.summary,
    scope: p.scope,
    sample: Boolean(p.sample),
  })),
  posts: posts.map((p) => ({
    slug: p.slug,
    title: p.title,
    category: p.category,
    image_url: p.image,
    image_alt: IMAGE_ALT[p.image] ?? p.title,
    summary: p.summary,
    body: p.body,
    sample: Boolean(p.sample),
    author: p.author ?? null,
    date: p.date ?? null,
  })),
  team: team.map((m, index) => ({
    slug: m.placeholder ? `placeholder-${index + 1}` : slugify(m.name),
    name: m.name,
    role: m.role,
    bio: m.bio,
    photo_url: m.photo ?? null,
    placeholder: Boolean(m.placeholder),
    sort_order: index,
  })),
  partners: partners.map((p) => ({
    name: p.name,
    type: p.type,
    logo_url: typeof p.logo === "string" ? p.logo : (p.logo?.src ?? null),
    website: p.url ?? null,
    placeholder: Boolean(p.placeholder),
  })),
  gallery: gallery.map((g) => ({
    image_url: g.image,
    alt: IMAGE_ALT[g.image] ?? g.caption,
    caption: g.caption,
    category: g.category,
    placeholder: Boolean(g.placeholder),
  })),
  open_roles: roles.map((r) => ({
    slug: r.slug,
    title: r.title,
    dept: r.dept,
    type: r.type,
    location: r.location,
    summary: r.summary,
    body: r.body,
    sample: Boolean(r.sample),
    active: true,
  })),
  impact_figures: impact.sections.flatMap((section, sIdx) =>
    section.stats.map((stat, idx) => ({
      label: stat.label,
      value: stat.value,
      section: section.key,
      note: section.title,
      placeholder: Boolean(stat.placeholder),
      sort_order: sIdx * 10 + idx,
    })),
  ),
};

if (dryRun) {
  console.log("Seed dry-run summary:");
  for (const [table, rows] of Object.entries(payload)) {
    console.log(`  ${table}: ${rows.length} rows`);
  }
  process.exit(0);
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.");
  process.exit(1);
}

const supabase = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });

async function upsertByConflict(table, rows, onConflict) {
  const { error } = await supabase.from(table).upsert(rows, { onConflict });
  if (error) throw new Error(`${table}: ${error.message}`);
  console.log(`Seeded ${table}: ${rows.length} rows`);
}

async function seedIfEmpty(table, rows) {
  const { count, error } = await supabase.from(table).select("*", { count: "exact", head: true });
  if (error) throw new Error(`${table}: ${error.message}`);
  if (count && count > 0) {
    console.log(`Skipped ${table}: already has ${count} rows`);
    return;
  }
  const { error: insErr } = await supabase.from(table).insert(rows);
  if (insErr) throw new Error(`${table}: ${insErr.message}`);
  console.log(`Seeded ${table}: ${rows.length} rows`);
}

try {
  await upsertByConflict("services", payload.services, "slug");
  await upsertByConflict("projects", payload.projects, "slug");
  await upsertByConflict("posts", payload.posts, "slug");
  await upsertByConflict("team", payload.team, "slug");
  await upsertByConflict("open_roles", payload.open_roles, "slug");
  await upsertByConflict("impact_figures", payload.impact_figures, "label");
  await seedIfEmpty("partners", payload.partners);
  await seedIfEmpty("gallery", payload.gallery);
  console.log("Supabase seed complete.");
} catch (err) {
  console.error("Seed failed:", err.message);
  process.exit(1);
}
