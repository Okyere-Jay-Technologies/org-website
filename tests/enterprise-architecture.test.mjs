import { test } from "node:test";
import assert from "node:assert/strict";
import {
  ALL_PERMISSIONS,
  DEFAULT_ROLE_MAP,
  DEFAULT_ROLES,
  canGrantPermissions,
  computeEffectivePermissions,
  hasAnyPermission,
  hasPermission,
  isValidSlug,
  sanitizeFields,
} from "../src/lib/rbac.js";
import {
  DEFAULT_EMAIL_TEMPLATES,
  escapeHtml,
  interpolate,
  renderEmailTemplate,
  safeUrl,
} from "../src/lib/email/templates.js";
import {
  generateReference,
  isValidCvBuffer,
  makeIdempotencyKey,
  safeNextPath,
  stripHeaderControlChars,
  validatePasswordPolicy,
} from "../src/lib/security.js";

test("RBAC matrix defines unique permissions across all 15 modules", () => {
  const keys = ALL_PERMISSIONS.map((p) => p.key);
  assert.equal(new Set(keys).size, keys.length);
  const modules = new Set(ALL_PERMISSIONS.map((p) => p.module));
  for (const mod of [
    "dashboard", "users", "staff", "roles", "jobs", "applications", "contacts",
    "messages", "emails", "notifications", "reports", "content", "settings", "security", "audit",
  ]) {
    assert.ok(modules.has(mod), `missing module ${mod}`);
  }
});

test("RBAC least-privilege defaults restrict editor, hr, support and viewer", () => {
  assert.ok(!hasPermission(DEFAULT_ROLE_MAP.viewer, "content.edit"));
  assert.ok(!hasPermission(DEFAULT_ROLE_MAP.editor, "staff.manage"));
  assert.ok(!hasPermission(DEFAULT_ROLE_MAP.editor, "applications.download"));
  assert.ok(!hasPermission(DEFAULT_ROLE_MAP.hr, "content.edit"));
  assert.ok(!hasPermission(DEFAULT_ROLE_MAP.hr, "roles.manage"));
  assert.ok(hasPermission(DEFAULT_ROLE_MAP.hr, "applications.download"));
  assert.ok(hasPermission(DEFAULT_ROLE_MAP.support, "contacts.view"));
  assert.ok(!hasPermission(DEFAULT_ROLE_MAP.support, "contacts.delete"));
  assert.ok(DEFAULT_ROLES.find((r) => r.slug === "admin").permissions.includes("audit.view"));
});

test("explicit deny override ALWAYS wins over role grants and allow overrides", () => {
  const effective = computeEffectivePermissions({
    rolePermissions: ["content.view", "content.edit", "content.delete"],
    overrides: [
      { permission_key: "applications.view", effect: "allow" },
      { permission_key: "content.delete", effect: "deny" },
      { permission_key: "applications.view", effect: "deny" },
    ],
  });
  assert.ok(hasPermission(effective, "content.view"));
  assert.ok(hasPermission(effective, "content.edit"));
  assert.ok(!hasPermission(effective, "content.delete"));
  assert.ok(!hasPermission(effective, "applications.view"));
  assert.ok(hasAnyPermission(effective, ["roles.manage", "content.edit"]));
});

test("canGrantPermissions blocks privilege escalation and invalid keys", () => {
  const editorPerms = DEFAULT_ROLE_MAP.editor;
  const escalation = canGrantPermissions(editorPerms, ["content.edit", "roles.manage"]);
  assert.equal(escalation.ok, false);
  assert.deepEqual(escalation.forbidden, ["roles.manage"]);

  const invalid = canGrantPermissions(editorPerms, ["fake.permission"]);
  assert.equal(invalid.ok, false);
  assert.deepEqual(invalid.invalid, ["fake.permission"]);

  const ok = canGrantPermissions(editorPerms, ["content.view", "content.edit"]);
  assert.equal(ok.ok, true);
});

test("sanitizeFields prevents mass assignment and isValidSlug validates slugs", () => {
  const clean = sanitizeFields({ title: "Hello", slug: "hello", isAdmin: true, role: "super_admin" }, ["title", "slug"]);
  assert.deepEqual(clean, { title: "Hello", slug: "hello" });
  assert.equal(isValidSlug("valid-slug_1"), true);
  assert.equal(isValidSlug("../bad"), false);
  assert.equal(isValidSlug("UPPER"), false);
});

test("email templates cover all major workflows and safely escape XSS and bad URLs", () => {
  const expected = [
    "application_confirmation",
    "application_admin_alert",
    "application_status_update",
    "contact_acknowledgement",
    "contact_admin_alert",
    "staff_invitation",
    "account_activation",
    "welcome_email",
    "email_verification",
    "password_reset",
    "password_changed",
    "email_changed",
    "security_alert",
    "reminder_notification",
    "platform_announcement",
  ];
  for (const key of expected) {
    assert.ok(DEFAULT_EMAIL_TEMPLATES[key], `missing template ${key}`);
    const out = renderEmailTemplate(DEFAULT_EMAIL_TEMPLATES[key], {
      user_name: '<script>alert("xss")</script>',
      user_email: "user@example.org",
      job_title: "Engineer",
      application_reference: "APP-123",
      message_reference: "MSG-456",
      application_status: "shortlisted",
      subject: "Test\r\nBcc: evil@attacker.tld",
      message_body: "Hello\nWorld",
      action_url: "javascript:alert(1)",
    });
    assert.ok(!out.html.includes("<script>"), `${key} leaked script tag`);
    assert.ok(!out.html.includes("javascript:"), `${key} leaked javascript URL`);
    assert.ok(!out.subject.includes("\r") && !out.subject.includes("\n"), `${key} leaked CRLF in subject`);
    assert.ok(out.text.length > 10, `${key} missing plain-text alternative`);
  }
  assert.equal(escapeHtml(`"<'&>`), "&quot;&lt;&#39;&amp;&gt;");
  assert.equal(safeUrl("https://okyerejayconsult.tech"), "https://okyerejayconsult.tech/");
  assert.equal(safeUrl("javascript:alert(1)"), "");
  assert.equal(interpolate("Hi {{name}}", { name: "<b>Ada</b>" }, { escape: true }), "Hi &lt;b&gt;Ada&lt;/b&gt;");
});

test("security helpers enforce password policy, CV magic bytes, references and safe redirects", () => {
  assert.equal(validatePasswordPolicy("weak").ok, false);
  assert.equal(validatePasswordPolicy("StrongPass1!").ok, true);

  assert.equal(isValidCvBuffer("pdf", Buffer.from("%PDF-1.7 test")), true);
  assert.equal(isValidCvBuffer("pdf", Buffer.from("MZ\x90\x00exe!")), false);
  assert.equal(isValidCvBuffer("docx", Buffer.from([0x50, 0x4b, 0x03, 0x04, 0, 0, 0, 0])), true);

  assert.match(generateReference("APP"), /^APP-\d{8}-[A-F0-9]{6}$/);
  assert.equal(makeIdempotencyKey("a", "b"), makeIdempotencyKey("a", "b"));
  assert.notEqual(makeIdempotencyKey("a", "b"), makeIdempotencyKey("a", "c"));

  assert.equal(stripHeaderControlChars("Hello\r\nBcc:x"), "Hello Bcc:x");
  assert.equal(safeNextPath("/admin/staff"), "/admin/staff");
  assert.equal(safeNextPath("//evil.com"), "/admin");
  assert.equal(safeNextPath("https://evil.com"), "/admin");
});

test("email provider selection prefers explicit choice, then Zoho/SMTP, then Resend", async () => {
  const { getEmailProvider, classifySmtpError } = await import("../src/lib/email/provider.js");
  assert.equal(getEmailProvider({}), null);
  assert.equal(getEmailProvider({ RESEND_API_KEY: "k" }), "resend");
  assert.equal(getEmailProvider({ SMTP_HOST: "smtppro.zoho.com", SMTP_USER: "u", SMTP_PASS: "p", RESEND_API_KEY: "k" }), "smtp");
  assert.equal(getEmailProvider({ SMTP_HOST: "smtppro.zoho.com", SMTP_USER: "u" }), null, "incomplete SMTP config must not be chosen");
  assert.equal(getEmailProvider({ EMAIL_PROVIDER: "resend", SMTP_HOST: "h", SMTP_USER: "u", SMTP_PASS: "p" }), "resend");
  // Honest statuses: permanent 5xx and auth errors fail, 4xx and network faults retry.
  assert.equal(classifySmtpError({ responseCode: 550 }), "failed");
  assert.equal(classifySmtpError({ responseCode: 451 }), "retrying");
  assert.equal(classifySmtpError({ code: "EAUTH" }), "failed");
  assert.equal(classifySmtpError({ code: "ETIMEDOUT" }), "retrying");
});
