import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { approach, mission, technologies, vision } from "../src/data/about.js";
import { team } from "../src/data/team.js";
import { BANNED } from "./banned.mjs";

const CONFIRMED_PEOPLE = new Set(["John Okyere"]);

test("every team entry is confirmed or flagged as a placeholder", () => {
  for (const member of team) {
    assert.ok(
      CONFIRMED_PEOPLE.has(member.name) || member.placeholder === true,
      `${member.name} must be confirmed or placeholder: true`,
    );
  }
});

test("the CEO is listed first with the confirmed role", () => {
  assert.equal(team[0].name, "John Okyere");
  assert.equal(team[0].role, "Chief Executive Officer");
  assert.notEqual(team[0].placeholder, true);
});

test("placeholder entries do not use real-looking names", () => {
  for (const member of team.filter((m) => m.placeholder)) {
    assert.equal(member.name, "Team member");
  }
});

test("technology logos exist", () => {
  for (const tech of technologies) assert.ok(existsSync(`public${tech.logo}`), tech.logo);
});

test("about copy is present and free of banned claims", () => {
  assert.ok(mission.length > 40 && vision.length > 40);
  assert.equal(approach.length, 4);
  const text = JSON.stringify({ mission, vision, approach, team }).toLowerCase();
  for (const banned of BANNED) assert.ok(!text.includes(banned.toLowerCase()), banned);
});
