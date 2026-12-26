import { test } from "node:test";
import assert from "node:assert/strict";
import { impact } from "../src/data/impact.js";
import { site } from "../src/data/site.js";
import { team } from "../src/data/team.js";
import { BANNED } from "./banned.mjs";

test("impact has the three sections, each marked to be supplied", () => {
  assert.deepEqual(impact.sections.map((s) => s.key), ["community", "training", "sustainability"]);
  for (const section of impact.sections) {
    assert.equal(section.placeholder, true, `${section.key} is flagged`);
    assert.ok(section.stats.length >= 2 && section.stats.length <= 3, `${section.key} has 2-3 figures`);
  }
});

test("every impact figure is an example flagged as placeholder", () => {
  for (const stat of impact.sections.flatMap((s) => s.stats)) {
    assert.equal(stat.placeholder, true, `${stat.label} must be placeholder: true until verified`);
    assert.ok(stat.value && stat.label);
  }
});

test("the setting to hide example figures exists", () => {
  assert.equal(typeof site.showPlaceholderFigures, "boolean");
});

test("impact and team copy contain no banned claims", () => {
  const text = JSON.stringify({ impact, team }).toLowerCase();
  for (const banned of BANNED) assert.ok(!text.includes(banned.toLowerCase()), banned);
});

test("leadership: the CEO has a bio and placeholders say their profile is to be supplied", () => {
  assert.ok(team[0].bio.length > 20);
  for (const member of team.filter((m) => m.placeholder)) assert.equal(member.bio, "Profile to be supplied.");
});
