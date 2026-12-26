import { test } from "node:test";
import assert from "node:assert/strict";
import { industries } from "../src/data/industries.js";
import { projects } from "../src/data/projects.js";
import { services } from "../src/data/services.js";
import { getIndustriesWithServices, getProject } from "../src/lib/content/index.js";

const serviceSlugs = new Set(services.map((service) => service.slug));

test("every industry links to existing services", () => {
  for (const industry of industries) {
    assert.ok(industry.services?.length > 0, `${industry.slug} has services`);
    for (const slug of industry.services) assert.ok(serviceSlugs.has(slug), `${industry.slug}: unknown service ${slug}`);
  }
});

test("getIndustriesWithServices resolves service titles", async () => {
  const list = await getIndustriesWithServices();
  assert.equal(list.length, industries.length);
  for (const industry of list) {
    for (const service of industry.services) assert.ok(service.title && service.slug, `${industry.slug} service`);
  }
});

test("projects have unique slugs, a known service and a scope list", () => {
  assert.equal(new Set(projects.map((project) => project.slug)).size, projects.length);
  for (const project of projects) {
    assert.ok(serviceSlugs.has(project.service), `${project.slug} service`);
    assert.ok(project.scope?.length >= 3, `${project.slug} scope`);
  }
});

test("sample projects never claim a client, date or results", () => {
  for (const project of projects.filter((item) => item.sample)) {
    assert.match(project.slug, /^sample-/, "sample slugs start with sample-");
    for (const key of ["client", "date", "year", "metrics", "results", "testimonial"]) {
      assert.equal(project[key], undefined, `${project.slug} must not have ${key}`);
    }
    const text = [project.summary, ...project.scope].join(" ");
    assert.doesNotMatch(text, /\d+\s?%|\bincreased\b|\breduced\b|\bsaved\b/i, `${project.slug} claims a result`);
  }
});

test("getProject adds the service and other projects", async () => {
  const project = await getProject(projects[0].slug);
  assert.equal(project.serviceInfo.slug, projects[0].service);
  assert.ok(project.otherProjects.length > 0 && project.otherProjects.length <= 3);
  assert.ok(project.otherProjects.every((other) => other.slug !== project.slug));
  assert.equal(await getProject("not-a-project"), null);
});
