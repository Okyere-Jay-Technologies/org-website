import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { partners } from "../src/data/partners.js";
import { getPartners } from "../src/lib/content/index.js";

test("partners are clients or partners with unique ids", () => {
  assert.ok(partners.length > 0);
  assert.equal(new Set(partners.map((p) => p.id)).size, partners.length);
  for (const item of partners) assert.ok(["client", "partner"].includes(item.type), `${item.id} type`);
  assert.ok(partners.some((p) => p.type === "client") && partners.some((p) => p.type === "partner"));
});

test("placeholder partners carry no real-looking brand data", () => {
  for (const item of partners.filter((p) => p.placeholder)) {
    assert.equal(item.logo, null, `${item.id} has no logo`);
    assert.equal(item.url, null, `${item.id} has no link`);
    assert.match(item.name, /^(Client|Partner) \d+$/, `${item.id} uses a generic name`);
  }
});

test("real partners have a name and an existing logo file", () => {
  for (const item of partners.filter((p) => !p.placeholder)) {
    assert.ok(item.name && item.name.length > 1, `${item.id} name`);
    const src = typeof item.logo === "string" ? item.logo : item.logo?.src;
    assert.ok(src && existsSync(`public${src}`), `${item.id} logo file`);
  }
});

test("getPartners filters by type", async () => {
  const clients = await getPartners("client");
  assert.ok(clients.length > 0 && clients.every((p) => p.type === "client"));
  assert.equal((await getPartners()).length, partners.length);
});
