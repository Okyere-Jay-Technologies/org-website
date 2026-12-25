import { test } from "node:test";
import assert from "node:assert/strict";
import config from "../scripts/routes.config.mjs";

test("route config lists absolute, unique routes", () => {
  assert.ok(config.routes.length > 0, "at least one route");
  for (const route of config.routes) {
    assert.match(route, /^\//, `${route} starts with /`);
  }
  assert.equal(new Set(config.routes).size, config.routes.length, "no duplicates");
});
