import { test } from "node:test";
import assert from "node:assert/strict";
import { site } from "../src/data/site.js";
import { services } from "../src/data/services.js";
import { FOOTER_NAV, MAIN_NAV, getContactCta, getFooterNav, getMainNav, getServiceMenu } from "../src/data/navigation.js";
import { LIVE_ROUTES, isLive } from "../src/data/routes.js";
import { BANNED } from "./banned.mjs";

// Every page the sitemap plans for, live now or later.
const PLANNED = [
  "/", "/about", "/leadership", "/impact", "/partners", "/gallery", "/careers", "/services", "/industries",
  "/projects", "/blog", "/insights", "/faq", "/contact", "/book", "/privacy", "/terms",
];

const allText = (value) => JSON.stringify(value);

test("site facts are the confirmed company details", () => {
  assert.equal(site.name, "OKYERE JAY TECHNOLOGIES");
  assert.equal(site.email, "hello@okyerejayconsult.tech");
  assert.equal(site.url, "https://www.okyerejayconsult.tech", "canonical host: the bare domain redirects to www");
  assert.equal(site.ceo.name, "John Okyere");
  assert.match(site.phone.href, /^tel:\+233\d{9}$/);
  assert.ok(site.socials && typeof site.socials === "object");
  for (const url of Object.values(site.socials)) assert.ok(url === "" || /^https:\/\//.test(url), "social links are empty or a real https URL");
});

test("there are exactly the ten confirmed service categories, in menu order", () => {
  assert.deepEqual(
    services.map((service) => service.slug),
    [
      "ai-data-automation", "software-engineering", "digital-platforms", "cloud-devops", "cybersecurity",
      "iot", "digital-consulting", "training", "bpo", "research-development",
    ],
  );
});

test("each service has the required fields", () => {
  for (const service of services) {
    for (const field of ["slug", "title", "icon", "summary", "intro"]) {
      assert.ok(typeof service[field] === "string" && service[field].length > 0, `${service.slug}.${field}`);
    }
    assert.match(service.slug, /^[a-z0-9-]+$/);
    assert.ok(service.capabilities.length >= 4, `${service.slug} lists its capabilities`);
    assert.ok(service.summary.length <= 160, `${service.slug} summary fits a card`);
  }
});

test("related services point at existing, different services", () => {
  const slugs = new Set(services.map((service) => service.slug));
  for (const service of services) {
    for (const related of service.related) {
      assert.ok(slugs.has(related), `${service.slug} -> ${related}`);
      assert.notEqual(related, service.slug);
    }
  }
});

test("navigation only targets planned pages, and only links to live pages or interim anchors", () => {
  const ok = (href) => isLive(href) || href.startsWith("/#") || href.startsWith("/about#");
  const all = [...MAIN_NAV, ...MAIN_NAV.flatMap((item) => item.children ?? []), ...Object.values(FOOTER_NAV).flat()];
  for (const item of all) assert.ok(PLANNED.includes(item.href), `${item.label} targets a planned page`);
  for (const item of getMainNav()) {
    assert.ok(ok(item.href), `${item.label} -> ${item.href}`);
    for (const child of item.children ?? []) assert.ok(ok(child.href), `${item.label} > ${child.label} -> ${child.href}`);
  }
  for (const links of Object.values(getFooterNav())) {
    for (const link of links) assert.ok(ok(link.href), `footer ${link.label} -> ${link.href}`);
  }
  for (const route of LIVE_ROUTES) assert.ok(PLANNED.includes(route), `${route} is planned`);
});

test("the Company menu holds the company pages in order", () => {
  const company = MAIN_NAV.find((item) => item.label === "Company");
  assert.deepEqual(
    company.children.map((child) => child.href),
    ["/about", "/leadership", "/impact", "/partners", "/gallery", "/careers"],
  );
});

test("the services menu covers every category", () => {
  const menu = getServiceMenu(services);
  assert.equal(menu.length, services.length);
  for (const item of menu) assert.match(item.href, /^\/services\/[a-z0-9-]+$/);
});

test("the contact CTA falls back to email until the contact page is live", () => {
  const cta = getContactCta(site);
  if (isLive("/contact")) assert.equal(cta.href, "/contact");
  else assert.match(cta.href, /^mailto:hello@okyerejayconsult\.tech/);
});

test("data contains no banned claims or template leftovers", () => {
  const text = allText({ site, services }).toLowerCase();
  for (const banned of BANNED) {
    const hit = banned instanceof RegExp ? banned.test(text) : text.includes(banned.toLowerCase());
    assert.ok(!hit, `found banned ${banned}`);
  }
});

test("renamed service slugs point at current services", async () => {
  const { RENAMED_SERVICES } = await import("../src/data/services.js");
  const slugs = new Set(services.map((service) => service.slug));
  for (const [oldSlug, newSlug] of Object.entries(RENAMED_SERVICES)) {
    assert.ok(!slugs.has(oldSlug), `${oldSlug} is retired`);
    assert.ok(slugs.has(newSlug), `${oldSlug} -> ${newSlug} exists`);
  }
});

test("every service has an image with alt text and a known icon", async () => {
  const { image } = await import("../src/data/images.js");
  const { ICON_NAMES } = await import("./helpers/icons.mjs");
  for (const service of services) {
    const picture = image(`/images/services/${service.slug}.webp`);
    assert.ok(picture.alt, `${service.slug} alt text`);
    assert.ok(ICON_NAMES.includes(service.icon), `${service.slug} icon ${service.icon}`);
  }
});
