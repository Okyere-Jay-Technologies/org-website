import { test } from "node:test";
import assert from "node:assert/strict";
import { validateContact, validateApply } from "../src/lib/validation.js";

test("validateContact accepts a well-formed submission", () => {
  const result = validateContact({ name: "Ada Lovelace", email: "ada@example.com", subject: "Hello", message: "Interested in your services." });
  assert.ok(result.ok);
  assert.equal(result.fields.name, "Ada Lovelace");
});

test("validateContact trims whitespace", () => {
  const result = validateContact({ name: "  Ada  ", email: "  ada@example.com  ", message: "  Hello  " });
  assert.ok(result.ok);
  assert.equal(result.fields.name, "Ada");
  assert.equal(result.fields.email, "ada@example.com");
  assert.equal(result.fields.message, "Hello");
});

test("validateContact rejects an empty submission", () => {
  const result = validateContact({});
  assert.ok(!result.ok);
  assert.ok(result.errors.name);
  assert.ok(result.errors.email);
  assert.ok(result.errors.message);
});

test("validateContact rejects a malformed email", () => {
  const result = validateContact({ name: "Ada", email: "not-an-email", message: "Hi" });
  assert.ok(!result.ok);
  assert.ok(result.errors.email);
});

test("validateContact rejects fields that are too long", () => {
  const longName = "A".repeat(101);
  const longMsg = "B".repeat(4001);
  const r = validateContact({ name: longName, email: "a@b.com", message: longMsg });
  assert.ok(!r.ok);
  assert.ok(r.errors.name);
  assert.ok(r.errors.message);
});

test("validateApply accepts a valid application", () => {
  const result = validateApply({ name: "Kofi Boateng", email: "kofi@example.com", role: "Engineer", cover: "I want to work here because..." });
  assert.ok(result.ok);
});

test("validateApply rejects missing name, email and cover", () => {
  const result = validateApply({});
  assert.ok(!result.ok);
  assert.ok(result.errors.name);
  assert.ok(result.errors.email);
  assert.ok(result.errors.cover);
});
