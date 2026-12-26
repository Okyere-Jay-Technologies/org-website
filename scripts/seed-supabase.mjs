#!/usr/bin/env node
/**
 * Seeds Supabase tables from src/data/*.js (idempotent upserts).
 *
 * Usage:
 *   node scripts/seed-supabase.mjs --dry-run   # validate payload without credentials
 *   node scripts/seed-supabase.mjs             # push to Supabase (requires env vars)
 */
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import path from "node:path";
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
import { DEFAULT_EMAIL_TEMPLATES } from "../src/lib/email/templates.js";
import { ALL_PERMISSIONS, DEFAULT_ROLES } from "../src/lib/rbac.js";

const dryRun = process.argv.includes("--dry-run");
const bootstrapIdx = process.argv.indexOf("--bootstrap-admin");
const bootstrapEmail = bootstrapIdx > -1 ? String(process.argv[bootstrapIdx + 1] ?? "").trim().toLowerCase() : "";
if (bootstrapIdx > -1 && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(bootstrapEmail)) {
  console.error("--bootstrap-admin requires an email address.");
  process.exit(1);
}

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
    // Needs supabase/migrations/20261227_profiles_bookings.sql.
    email: m.email || null,
    linkedin_url: m.socials?.linkedin || null,
    x_url: m.socials?.x || null,
    github_url: m.socials?.github || null,
    instagram_url: m.socials?.instagram || null,
    website_url: m.socials?.website || null,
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
  permissions: ALL_PERMISSIONS.map(({ key, module, action, label, description, is_sensitive }) => ({
    key,
    module,
    action,
    label,
    description,
    is_sensitive,
  })),
  rbac_roles: DEFAULT_ROLES.map(({ slug, name, description, is_system }) => ({
    slug,
    name,
    description,
    is_system,
    is_active: true,
  })),
  email_templates: Object.values(DEFAULT_EMAIL_TEMPLATES).map((t) => ({
    key: t.key,
    name: t.name,
    category: t.category,
    subject: t.subject,
    html_body: t.html_body,
    text_body: t.text_body,
    action_label: t.action_label ?? null,
    is_active: true,
  })),
};

if (dryRun) {
  console.log("Seed dry-run summary:");
  for (const [table, rows] of Object.entries(payload)) {
    console.log(`  ${table}: ${rows.length} rows`);
  }
  process.exit(0);
}

// Load .env / .env.local the way Next.js does (including $VAR references). Variables already set in
// the shell or CI win. @next/env ships with next; it is resolved through next because pnpm does
// not hoist it.
{
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  try {
    const fromRoot = createRequire(path.join(root, "package.json"));
    const nextDir = path.dirname(fromRoot.resolve("next/package.json"));
    createRequire(path.join(nextDir, "package.json"))("@next/env").loadEnvConfig(root, false, { info() {}, error: console.error });
  } catch {
    // next not installed: rely on the environment.
  }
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
  await upsertByConflict("permissions", payload.permissions, "key");
  await upsertByConflict("rbac_roles", payload.rbac_roles, "slug");
  await upsertByConflict("email_templates", payload.email_templates, "key");

  // Map default role permissions idempotently.
  const { data: roleRows } = await supabase.from("rbac_roles").select("id, slug");
  const { data: permRows } = await supabase.from("permissions").select("id, key");
  if (roleRows?.length && permRows?.length) {
    const roleIdBySlug = new Map(roleRows.map((r) => [r.slug, r.id]));
    const permIdByKey = new Map(permRows.map((p) => [p.key, p.id]));
    const mappings = [];
    for (const role of DEFAULT_ROLES) {
      const roleId = roleIdBySlug.get(role.slug);
      if (!roleId) continue;
      for (const permKey of role.permissions) {
        const permId = permIdByKey.get(permKey);
        if (permId) mappings.push({ role_id: roleId, permission_id: permId });
      }
    }
    if (mappings.length > 0) {
      await supabase.from("role_permissions").upsert(mappings, { onConflict: "role_id,permission_id" });
      console.log(`Seeded role_permissions: ${mappings.length} mappings`);
    }
  }

  // Optional: grant super_admin to an EXISTING auth user (create them first in Supabase Auth).
  // Usage: pnpm seed:supabase -- --bootstrap-admin you@example.org
  if (bootstrapEmail) {
    const { data: list, error: listErr } = await supabase.auth.admin.listUsers({ perPage: 1000 });
    if (listErr) throw new Error(`bootstrap-admin: ${listErr.message}`);
    const target = list.users.find((u) => u.email?.toLowerCase() === bootstrapEmail);
    if (!target) throw new Error(`bootstrap-admin: no auth user with email ${bootstrapEmail}. Create the user first.`);
    const { data: superRole } = await supabase.from("rbac_roles").select("id").eq("slug", "super_admin").maybeSingle();
    if (!superRole) throw new Error("bootstrap-admin: super_admin role missing; seeding RBAC must succeed first.");
    await supabase.from("user_role_assignments").upsert({ user_id: target.id, role_id: superRole.id }, { onConflict: "user_id,role_id" });
    await supabase.from("staff_profiles").upsert({ user_id: target.id, email: target.email, status: "active" }, { onConflict: "user_id" });
    // app_metadata is service-role-only (user_metadata is user-editable and never trusted).
    await supabase.auth.admin.updateUserById(target.id, { app_metadata: { role: "super_admin" } });
    console.log(`Granted super_admin to ${bootstrapEmail}`);
  }
  console.log("Supabase seed complete.");
} catch (err) {
  console.error("Seed failed:", err.message);
  process.exit(1);
}
