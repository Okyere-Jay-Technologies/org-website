import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { blocksToText, textToBlocks } from "../src/lib/blocksText.js";
import { createSupabaseSource } from "../src/lib/content/supabase.js";
import { isSafeImageUrl, normalizeContentPayload } from "../src/lib/contentFields.js";
import { detectImageType } from "../src/lib/imageType.js";

const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), "utf8");

test("body text <-> blocks round-trips every block type the site renders", () => {
  const blocks = [
    { type: "h2", text: "About the role" },
    { type: "p", text: "You will build things." },
    { type: "list", items: ["Design", "Build"] },
    { type: "steps", items: ["Apply", "Interview"] },
    { type: "quote", text: "Ship it." },
  ];
  assert.deepEqual(textToBlocks(blocksToText(blocks)), blocks);
  assert.deepEqual(textToBlocks("Line one\nline two\n\n\n## Next"), [
    { type: "p", text: "Line one line two" },
    { type: "h2", text: "Next" },
  ]);
  assert.deepEqual(textToBlocks("   \n\n"), []);
  assert.equal(blocksToText([{ type: "unknown", text: "x" }, { type: "p", text: "kept" }]), "kept");
});

test("image type comes from the file bytes; SVG and other files are refused", () => {
  const pad = (arr) => Uint8Array.from([...arr, ...new Array(16).fill(0)]);
  assert.equal(detectImageType(pad([0x89, 0x50, 0x4e, 0x47]))?.ext, "png");
  assert.equal(detectImageType(pad([0xff, 0xd8, 0xff, 0xe0]))?.ext, "jpg");
  assert.equal(detectImageType(pad([...Buffer.from("GIF89a")]))?.ext, "gif");
  assert.equal(detectImageType(pad([...Buffer.from("RIFF"), 0, 0, 0, 0, ...Buffer.from("WEBP")]))?.ext, "webp");
  assert.equal(detectImageType(pad([0, 0, 0, 0x1c, ...Buffer.from("ftypavif")]))?.ext, "avif");
  assert.equal(detectImageType(pad([...Buffer.from('<svg xmlns="http://www.w3.org/2000/svg">')])), null);
  assert.equal(detectImageType(pad([...Buffer.from("%PDF-1.7")])), null);
  assert.equal(detectImageType(Uint8Array.from([0x89, 0x50])), null);
});

test("image and link fields accept only safe values", () => {
  for (const ok of ["", "https://cdn.example.com/a.png", "/images/partners/acme.webp"]) assert.equal(isSafeImageUrl(ok), true, ok);
  for (const bad of ["http://insecure.example/a.png", "javascript:alert(1)", "data:image/png;base64,AAA", "//evil.example/a.png", "/images/../secret"]) {
    assert.equal(isSafeImageUrl(bad), false, bad);
  }
  const p = { logo_url: " https://x.example/l.png ", website: "", placeholder: "true" };
  assert.equal(normalizeContentPayload(p, { image: ["logo_url"], link: ["website"], bool: ["placeholder"] }), null);
  assert.deepEqual(p, { logo_url: "https://x.example/l.png", website: null, placeholder: true });
  assert.match(normalizeContentPayload({ website: "http://x.example" }, { link: ["website"] }), /https/);
});

test("lists, numbers, dates, choices and bodies are typed or refused", () => {
  const p = { scope: "Design\n\n Build \n", sort_order: "3", closes_at: "", type: "Contract", body: [{ type: "p", text: "Hi" }] };
  const err = normalizeContentPayload(p, { list: ["scope"], int: ["sort_order"], date: ["closes_at"], choice: { type: ["Full-time", "Contract"] }, blocks: ["body"] });
  assert.equal(err, null);
  assert.deepEqual(p.scope, ["Design", "Build"]);
  assert.equal(p.sort_order, 3);
  assert.equal(p.closes_at, null);
  assert.match(normalizeContentPayload({ sort_order: "-1" }, { int: ["sort_order"] }), /whole number/);
  assert.match(normalizeContentPayload({ date: "31/12/2026" }, { date: ["date"] }), /YYYY-MM-DD/);
  assert.match(normalizeContentPayload({ type: "Forever" }, { choice: { type: ["Full-time"] } }), /choose one of/);
  assert.match(normalizeContentPayload({ body: [{ type: "script", text: "x" }] }, { blocks: ["body"] }), /body/);
  assert.equal(normalizeContentPayload({}, { int: ["sort_order"] }), null, "absent keys are left alone");
});

test("every public field has an admin input, with the right type", () => {
  const expect = {
    partners: { name: null, type: "select", logo_url: "image", website: "url", placeholder: "checkbox" },
    gallery: { image_url: "image", alt: null, caption: null, category: "select", placeholder: "checkbox" },
    projects: { title: null, slug: null, service: "select", summary: "textarea", scope: "list", image_url: "image", image_alt: null, sample: "checkbox" },
    posts: { title: null, slug: null, category: "select", summary: "textarea", body: "blocks", image_url: "image", image_alt: null, author: null, date: "date", sample: "checkbox" },
    services: { title: null, short_title: null, icon: "select", summary: "textarea", intro: "textarea", capabilities: "list", related: "list", image_url: "image", sort_order: "number" },
    impact: { label: null, value: null, section: "select", note: null, sort_order: "number", placeholder: "checkbox" },
    roles: { title: null, slug: null, dept: null, type: "select", location: null, summary: "textarea", body: "blocks", closes_at: "date", active: "checkbox", sample: "checkbox" },
    team: { photo_url: "image", placeholder: "checkbox" },
  };
  for (const [page, fields] of Object.entries(expect)) {
    const src = read(`src/pages/admin/${page}.jsx`);
    for (const [key, type] of Object.entries(fields)) {
      const m = src.match(new RegExp(`\\{ key: "${key}", label: "[^"]+"(, type: "(\\w+)")?`));
      assert.ok(m, `${page}: no admin input for ${key}`);
      assert.equal(m[2] ?? null, type, `${page}.${key} should be ${type ?? "text"}`);
    }
  }
});

test("each content API types its fields and accepts every admin input", () => {
  const apis = ["partners", "gallery", "projects", "posts", "services", "impact", "roles", "team"];
  for (const name of apis) {
    const src = read(`src/pages/api/admin/${name}.js`);
    assert.match(src, /fieldTypes: \{/, `${name} API normalizes field types`);
    const allowed = src.match(/allowedFields: \[([^\]]+)\]/)[1];
    const page = read(`src/pages/admin/${name}.jsx`);
    for (const [, key] of page.matchAll(/\{ key: "(\w+)", label:/g)) {
      if (name === "team" && key.endsWith("_url") && key !== "photo_url") continue; // link fields come from TEAM_LINK_FIELDS
      assert.ok(allowed.includes(`"${key}"`), `${name}: admin field ${key} is not accepted by the API`);
    }
  }
  assert.match(read("src/lib/supabase/apiFactory.js"), /normalizeContentPayload\(payload, fieldTypes\)/);
});

test("upload API: permission-guarded, byte-checked, size-capped, public bucket only", () => {
  const src = read("src/pages/api/admin/upload.js");
  // Content images need a content permission; a staff member's own profile photo needs only a session.
  assert.ok(src.includes('requireApiPermission(req, res, ownPhoto ? "dashboard.view" : ["content.create", "content.edit"])'));
  assert.ok(src.includes('const ownPhoto = req.body?.folder === "avatars";'));
  assert.match(src, /detectImageType\(bytes\)/);
  assert.match(src, /MAX_BYTES = 3 \* 1024 \* 1024/);
  assert.match(src, /\.from\("media"\)/);
  assert.ok(!src.includes('from("applications")'));
});

test("public mapping: uploaded images never crash next/image, logos beat placeholders, closed roles hide", async () => {
  const rows = {
    partners: [{ id: 1, name: "Acme", type: "partner", logo_url: "https://x.supabase.co/storage/v1/object/public/media/partners/a.png", website: "https://acme.example", placeholder: true }],
    services: [{ slug: "cloud-devops", title: "Cloud", image_url: "https://x.supabase.co/storage/v1/object/public/media/services/c.webp" }],
    open_roles: [
      { slug: "open", title: "Open", active: true, closes_at: null },
      { slug: "closed", title: "Closed", active: true, closes_at: "2020-01-01" },
      { slug: "off", title: "Off", active: false },
    ],
  };
  const fakeClient = { from: (table) => ({ select: () => ({ order: async () => ({ data: rows[table] ?? [], error: null }) }) }) };
  const source = createSupabaseSource({ clientFactory: async () => fakeClient });

  const [partner] = await source.partners();
  assert.equal(partner.placeholder, false, "a real logo shows even if the placeholder box was left ticked");
  assert.equal(partner.logo.unoptimized, true);
  assert.equal(partner.url, "https://acme.example");

  const [service] = await source.services();
  assert.match(service.image.src, /supabase\.co/, "admin image wins over the bundled one");
  assert.equal(service.image.unoptimized, true);

  const roles = await source.roles();
  assert.deepEqual(roles.map((r) => r.slug), ["open"]);
});

test("every public component that renders a CMS image passes unoptimized through", () => {
  const files = [
    "src/components/sections/TeamGrid.jsx", "src/components/ui/Lightbox.jsx", "src/components/ui/LogoMarquee.jsx",
    "src/components/ui/PostCard.jsx", "src/components/ui/ProjectCard.jsx", "src/pages/blog/[slug].jsx", "src/pages/gallery.jsx",
    "src/pages/leadership.jsx", "src/pages/partners.jsx", "src/pages/projects/[slug].jsx", "src/pages/services/index.jsx",
    "src/components/home/FeaturedServices.jsx",
  ];
  for (const f of files) assert.match(read(f), /unoptimized=\{[\w.]+\.unoptimized\}/, f);
  assert.match(read("src/pages/partners.jsx"), /href=\{item\.url\}/, "partner logos link to their website");
});
