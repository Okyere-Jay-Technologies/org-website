import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { cleanBookingChange } from "../src/lib/calBooking.js";
import { STAFF_STARTED_NOTE, cleanCompose, isStaffStarted } from "../src/lib/enquiries.js";
import { DEFAULT_EMAIL_TEMPLATES, renderEmailTemplate } from "../src/lib/email/templates.js";

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const NOW = Date.parse("2027-01-05T10:00:00Z");

test("booking changes: reschedule needs a future time within 90 days, cancel needs none", () => {
  assert.deepEqual(cleanBookingChange({ action: "cancel", reason: " Sorry\nsomething came up " }, NOW), { action: "cancel", reason: "Sorry something came up" });
  assert.equal(cleanBookingChange({ action: "reschedule", start: "2027-01-06T09:15:00.000Z" }, NOW).start, "2027-01-06T09:15:00.000Z");
  for (const start of ["2027-01-04T09:00:00Z", "2027-06-01T09:00:00Z", "tomorrow", "2027-01-06 09:00", ""]) {
    assert.ok(cleanBookingChange({ action: "reschedule", start }, NOW).error, start);
  }
  assert.ok(cleanBookingChange({ action: "delete" }, NOW).error);
  assert.equal(cleanBookingChange({ action: "cancel", reason: "x".repeat(900) }, NOW).reason.length, 300);
});

test("new email: validated, header-safe subject and name", () => {
  const ok = cleanCompose({ name: "Ama <b>Mensah</b>", email: " AMA@Example.com ", subject: "Hello\r\nBcc: x@y.z", body: "Hi Ama" });
  assert.equal(ok.email, "ama@example.com");
  assert.ok(!/[\r\n<>]/.test(ok.name + ok.subject));
  assert.ok(cleanCompose({ name: "Ama", email: "not-an-email", subject: "Hi", body: "Hello" }).error);
  assert.ok(cleanCompose({ name: "Ama", email: "a@b.co", subject: "", body: "Hello" }).error);
  assert.ok(cleanCompose({ name: "Ama", email: "a@b.co", subject: "Hi", body: "x".repeat(10001) }).error);
});

test("conversations we start are marked and never quote a client message", () => {
  assert.ok(isStaffStarted({ message: STAFF_STARTED_NOTE }));
  assert.ok(!isStaffStarted({ message: "Hello, I need a website" }));
  const out = renderEmailTemplate(DEFAULT_EMAIL_TEMPLATES.client_message, {
    user_name: "Ama", subject: "Following up", message_reference: "MSG-20270105-ABC123", message_body: "Thanks for meeting us.", action_url: "https://www.okyerejayconsult.tech/book",
  });
  assert.equal(out.subject, "Following up [MSG-20270105-ABC123]");
  assert.ok(out.html.includes("Thanks for meeting us.") && !out.html.includes("Your message:"));
});

test("admin API: new email and booking changes are staff-only, same-site and rate limited", () => {
  const messages = read("src/pages/api/admin/messages.js");
  assert.match(messages, /isCrossSiteWrite\(req\)[\s\S]*requireApiPermission\(req, res, \["contacts\.reply", "contacts\.edit"\]\)[\s\S]*compose\(/);
  assert.match(messages, /composeLimiter\.consume/);
  const bookings = read("src/pages/api/admin/bookings.js");
  const change = bookings.slice(bookings.indexOf("async function changeBooking"));
  assert.match(change, /isCrossSiteWrite[\s\S]*requireApiPermission[\s\S]*changeLimiter\.consume/);
  // The Cal.com uid comes from our database row, never from the browser.
  assert.match(change, /select\("id, cal_uid[^"]*"\)\.eq\("id", id\)/);
  assert.doesNotMatch(change, /req\.body\??\.(cal_uid|uid)/);
});

test("admin sidebar: every admin page is reachable and sections collapse", () => {
  const layout = read("src/components/admin/AdminLayout.jsx");
  for (const page of ["messages", "bookings", "newsletter", "applications", "company", "services", "projects", "posts", "roles", "team", "partners", "gallery", "impact", "staff", "access-control", "email-templates", "email-logs", "audit", "settings", "notifications"]) {
    assert.ok(layout.includes(`href: "/admin/${page}"`), page);
  }
  assert.match(layout, /aria-expanded=\{expanded\}/);
  assert.match(layout, /aria-controls=\{listId\}/);
});
