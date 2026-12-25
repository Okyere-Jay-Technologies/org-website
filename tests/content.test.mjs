import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { domains, process, reasons } from "../src/data/company.js";
import { image, IMAGE_ALT } from "../src/data/images.js";
import { industries } from "../src/data/industries.js";
import { insights } from "../src/data/insights.js";
import { projects } from "../src/data/projects.js";
import { serviceImage, services } from "../src/data/services.js";
import { BANNED } from "./banned.mjs";

const hasBanned = (value) => {
  const text = JSON.stringify(value).toLowerCase();
  return BANNED.filter((banned) => text.includes(String(banned).toLowerCase()));
};

test("sample projects carry no client, date, metrics or results", () => {
  for (const project of projects.filter((p) => p.sample)) {
    for (const field of ["client", "date", "year", "metrics", "results", "testimonial"]) {
      assert.equal(project[field], undefined, `${project.slug} must not have ${field}`);
    }
    assert.match(project.slug, /^sample-/, "sample slugs start with sample-");
  }
});

test("projects reference existing services and images", () => {
  const slugs = new Set(services.map((s) => s.slug));
  for (const project of projects) {
    assert.ok(slugs.has(project.service), `${project.slug} service`);
    assert.ok(image(project.image).width > 0, `${project.slug} image`);
  }
});

test("every registered image file exists and is described", () => {
  for (const src of Object.keys(IMAGE_ALT)) {
    assert.ok(existsSync(`public${src}`), `${src} exists`);
    assert.ok(image(src).height > 0, `${src} has dimensions`);
  }
  for (const service of services) assert.ok(image(serviceImage(service.slug)).alt, `${service.slug} image alt`);
});

test("homepage content lists are complete", () => {
  assert.equal(process.length, 6);
  assert.equal(reasons.length, 4);
  assert.ok(domains.length >= 8);
  assert.ok(industries.length >= 6);
  assert.equal(new Set(industries.map((i) => i.slug)).size, industries.length);
});

test("content has no banned claims", () => {
  assert.deepEqual(hasBanned({ process, reasons, domains, industries, projects, insights }), []);
});
