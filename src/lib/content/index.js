/**
 * Content layer. Pages get all content through these async functions (in getStaticProps),
 * never by importing src/data directly. The source is the data files today; Phase 5
 * switches to Supabase when it is configured, behind the same functions.
 *
 * Every function returns JSON-serializable data (no undefined values), as Next.js props require.
 */
import { fileSource } from "./files.js";
import { supabaseSource } from "./supabase.js";

const hasSupabase = () =>
  Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY),
  );

let source = hasSupabase() ? supabaseSource : fileSource;

/** Lets tests or the Supabase adapter swap the source. */
export function setContentSource(next) {
  source = next;
}

export function getContentSource() {
  return source;
}

const serializable = (value) => (value === undefined ? null : JSON.parse(JSON.stringify(value)));
const bySlug = (list, slug) => list.find((item) => item.slug === slug) ?? null;

export async function getSite() {
  return serializable(await source.site());
}

export async function getServices() {
  return serializable(await source.services());
}

export async function getService(slug) {
  const services = await getServices();
  const service = bySlug(services, slug);
  if (!service) return null;
  return {
    ...service,
    relatedServices: service.related.map((related) => bySlug(services, related)).filter(Boolean),
  };
}

const serviceLink = ({ slug, title, icon, summary }) => ({ slug, title, icon, summary });

export async function getIndustries() {
  return serializable(await source.industries());
}

/** Industries with their related services resolved to { slug, title, icon, summary }. */
export async function getIndustriesWithServices() {
  const [industries, services] = await Promise.all([getIndustries(), getServices()]);
  return industries.map((industry) => ({
    ...industry,
    services: (industry.services ?? [])
      .map((slug) => bySlug(services, slug))
      .filter(Boolean)
      .map(serviceLink),
  }));
}

export async function getProjects() {
  return serializable(await source.projects());
}

/** One project with its service resolved and up to three other projects. */
export async function getProject(slug) {
  const [projects, services] = await Promise.all([getProjects(), getServices()]);
  const project = bySlug(projects, slug);
  if (!project) return null;
  const service = bySlug(services, project.service);
  return {
    ...project,
    scope: project.scope ?? [],
    serviceInfo: service ? serviceLink(service) : null,
    otherProjects: projects.filter((item) => item.slug !== slug).slice(0, 3),
  };
}

export async function getTeam() {
  return serializable(await source.team());
}

/** Clients and partners. Pass a type ("client" or "partner") to filter. */
export async function getPartners(type) {
  const list = serializable(await source.partners());
  return type ? list.filter((item) => item.type === type) : list;
}

/** Gallery items (with resolved images) and the category list. */
export async function getGallery() {
  return serializable(await source.gallery());
}

const blockText = (block) => [block.text, ...(block.items ?? [])].filter(Boolean).join(" ");

/** Minutes to read a post body at about 200 words a minute (at least one). */
export function readingMinutes(body = []) {
  const words = body.map(blockText).join(" ").split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}

const withMeta = (post) => ({
  ...post,
  date: post.date ?? null,
  author: post.author ?? null,
  readingMinutes: readingMinutes(post.body),
});

/** Real posts first, newest first; samples after. */
const byDate = (a, b) => (a.sample === b.sample ? (b.date ?? "").localeCompare(a.date ?? "") : a.sample ? 1 : -1);

/** Post summaries for lists (no body). */
export async function getPosts() {
  const posts = serializable(await source.posts());
  return posts
    .map(withMeta)
    .sort(byDate)
    .map(({ body, ...summary }) => summary);
}

/** One full post with its body and up to three other posts. */
export async function getPost(slug) {
  const posts = serializable(await source.posts());
  const post = bySlug(posts, slug);
  if (!post) return null;
  const otherPosts = (await getPosts()).filter((item) => item.slug !== slug).slice(0, 3);
  return { ...withMeta(post), otherPosts };
}

/** Copy blocks for a page or shared area: "about", "company" and, later, "home", "impact", "privacy", "terms". */
export async function getPage(key) {
  return serializable(await source.page(key));
}

/** All open roles (summaries without body). Real roles first, samples after. */
export async function getRoles() {
  const list = serializable(await source.roles());
  return list
    .sort((a, b) => (a.sample === b.sample ? 0 : a.sample ? 1 : -1))
    .map(({ body, ...summary }) => summary);
}

/** One role with its full body and other open roles. */
export async function getRole(slug) {
  const list = serializable(await source.roles());
  const role = bySlug(list, slug);
  if (!role) return null;
  const otherRoles = list.filter((r) => r.slug !== slug).slice(0, 3).map(({ body, ...s }) => s);
  return { ...role, body: role.body ?? [], otherRoles };
}

/** Data the header and footer need on every page. */
export async function getLayoutData() {
  const [site, services] = await Promise.all([getSite(), getServices()]);
  return {
    site,
    services: services.map(({ slug, title, shortTitle = null, icon, summary }) => ({ slug, title, shortTitle, icon, summary })),
  };
}

/** Standard getStaticProps result: layout data plus page props. */
/**
 * Props for every public page. Admin saves refresh pages at once (/api/revalidate); the 5-minute
 * revalidate is a safety net so an edit always appears even if that call was missed.
 */
export const REVALIDATE_SECONDS = 300;
export async function pageProps(props = {}) {
  return { props: { layout: await getLayoutData(), ...props }, revalidate: REVALIDATE_SECONDS };
}
