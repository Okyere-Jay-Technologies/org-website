import { test } from "node:test";
import assert from "node:assert/strict";
import {
  getIndustries,
  getLayoutData,
  getPage,
  getPost,
  getPosts,
  getProject,
  getProjects,
  getService,
  getServices,
  getSite,
  getTeam,
  pageProps,
} from "../src/lib/content/index.js";
import { site } from "../src/data/site.js";
import { services } from "../src/data/services.js";
import { projects } from "../src/data/projects.js";
import { industries } from "../src/data/industries.js";
import { team } from "../src/data/team.js";

/** Values must survive JSON (Next.js props): no undefined, functions or class instances. */
const isSerializable = (value) => JSON.stringify(JSON.parse(JSON.stringify(value))) === JSON.stringify(value);

test("getSite returns the site facts", async () => {
  assert.deepEqual(await getSite(), JSON.parse(JSON.stringify(site)));
});

test("services come back in order with resolved images", async () => {
  const list = await getServices();
  assert.deepEqual(list.map((s) => s.slug), services.map((s) => s.slug));
  for (const service of list) {
    assert.ok(service.image.src && service.image.width && service.image.alt, `${service.slug} image`);
  }
});

test("getService adds related services and returns null for unknown slugs", async () => {
  const first = await getService(services[0].slug);
  assert.equal(first.relatedServices.length, services[0].related.length);
  assert.equal(await getService("not-a-service"), null);
});

test("projects, industries and team match the data files", async () => {
  assert.equal((await getProjects()).length, projects.length);
  assert.equal((await getIndustries()).length, industries.length);
  const members = await getTeam();
  assert.equal(members.length, team.length);
  assert.equal(members[0].photo, null, "the CEO has no invented photo");
  assert.ok(members[1].photo.src, "placeholder photos resolve");
  assert.equal(await getProject("nope"), null);
  assert.equal(await getPost("nope"), null);
  assert.ok(Array.isArray(await getPosts()));
});

test("pages return their copy blocks", async () => {
  const about = await getPage("about");
  assert.ok(about.mission && about.vision && about.overview.length > 0);
  assert.ok(about.images.hero.src);
  const company = await getPage("company");
  assert.ok(company.process.length && company.reasons.length && company.domains.length);
  assert.equal(await getPage("unknown"), null);
});

test("layout data and page props are serializable", async () => {
  const layout = await getLayoutData();
  assert.equal(layout.services.length, services.length);
  assert.ok(isSerializable(layout));
  const result = await pageProps({ example: 1 });
  assert.ok(result.props.layout && result.props.example === 1);
  for (const getter of [getServices, getProjects, getTeam, () => getPage("about"), () => getPage("company")]) {
    assert.ok(isSerializable(await getter()));
  }
});
