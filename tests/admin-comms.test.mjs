import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { DEFAULT_EMAIL_TEMPLATES, EMAIL_SOCIAL_ICONS, LINK_EXPIRY_NOTES, renderEmailTemplate } from "../src/lib/email/templates.js";
import { POST_CATEGORIES, posts } from "../src/data/posts.js";
import { UPLOAD_FOLDERS } from "../src/lib/imageType.js";
import { calBookingUrl, cleanCallInvite } from "../src/lib/calBooking.js";

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");

test("enquiry reply email: reference in subject, logo, signature, socials, copyable link", () => {
  const out = renderEmailTemplate(
    DEFAULT_EMAIL_TEMPLATES.contact_reply,
    { user_name: "Ama", subject: "Website project", message_reference: "OJT-MSG-123", message_body: "Thanks <b>Ama</b>\nLine two", original_message: "Hello", action_url: "https://www.okyerejayconsult.tech/book" },
    { brand: { socials: [{ label: "LinkedIn", url: "https://linkedin.com/company/ojt" }, { label: "Bad", url: "javascript:alert(1)" }] }, signature: { name: "John Okyere", title: "CEO", email: "hello@okyerejayconsult.tech" } },
  );
  assert.equal(out.subject, "Re: Website project [OJT-MSG-123]");
  assert.ok(out.html.includes("/brand/logo-lockup-dark.png"), "logo");
  assert.ok(out.html.includes("John Okyere") && out.html.includes("CEO"), "signature");
  assert.ok(out.html.includes("https://linkedin.com/company/ojt") && !out.html.includes("javascript:"), "only https socials");
  assert.ok(out.html.includes("Copy and paste this address") && out.html.includes(">https://www.okyerejayconsult.tech/book</span>"), "copyable fallback link");
  assert.ok(out.html.includes("Thanks &lt;b&gt;Ama&lt;/b&gt;<br/>Line two"), "reply text escaped, line breaks kept");
  assert.ok(out.html.includes("we never ask for passwords"), "safety note");
  assert.ok(out.text.includes("John Okyere") && out.text.includes("OJT-MSG-123"));
});

test("email shell: subject not repeated as a heading, social icons as PNG, preview line", () => {
  const out = renderEmailTemplate(
    DEFAULT_EMAIL_TEMPLATES.contact_acknowledgement,
    { user_name: "Ama", message_reference: "OJT-MSG-9" },
    { brand: { siteUrl: "https://www.okyerejayconsult.tech", socials: [{ key: "linkedin", label: "LinkedIn", url: "https://linkedin.com/company/ojt" }, { key: "website", label: "Website", url: "https://example.org" }] } },
  );
  assert.ok(!/<h1\b/.test(out.html), "no heading repeating the subject");
  assert.ok(out.html.includes(`<title>${out.subject.replace(/\(/g, "(")}</title>`), "subject kept only in <title>");
  assert.ok(out.html.includes("Enquiries \u00b7 OJT-MSG-9"), "category label with reference");
  assert.ok(out.html.includes('src="https://www.okyerejayconsult.tech/brand/social/linkedin.png"') && out.html.includes('alt="LinkedIn"'), "PNG social icon with alt text");
  assert.ok(!out.html.includes(".svg"), "no SVG images in email");
  assert.ok(/display:none[^>]*>Thank you for contacting/.test(out.html), "preview line skips the greeting");
});

test("every social icon used in emails exists as a PNG", () => {
  for (const key of EMAIL_SOCIAL_ICONS) assert.ok(existsSync(`public/brand/social/${key}.png`), key);
});

test("one-time link emails say when the link expires", () => {
  const reset = renderEmailTemplate(DEFAULT_EMAIL_TEMPLATES.password_reset, { user_name: "A", user_email: "a@b.co", action_url: "https://www.okyerejayconsult.tech/api/auth/confirm?x=1" });
  assert.ok(reset.html.includes("expires 60 minutes") && reset.text.includes(LINK_EXPIRY_NOTES.password_reset));
  const invite = renderEmailTemplate(DEFAULT_EMAIL_TEMPLATES.staff_invitation, { user_name: "A", action_url: "https://www.okyerejayconsult.tech/x" });
  assert.ok(invite.html.includes("expires within 24 hours"));
});

test("auth links carry a signed expiry that the confirm route enforces", async () => {
  process.env.AUTH_LINK_SECRET = "test-secret-for-links";
  const { buildConfirmUrl, confirmLinkProblem, LINK_LIFETIME_MS } = await import("../src/lib/supabase/authLinks.js").catch(() => ({}));
  if (!buildConfirmUrl) {
    // The module uses the @/ alias, which plain node cannot resolve: check the source instead.
    const src = read("src/lib/supabase/authLinks.js");
    assert.ok(src.includes("recovery: 60 * 60_000") && src.includes("invite: 24 * 60 * 60_000"));
    assert.ok(src.includes("timingSafeEqual(expected, given)"));
    assert.ok(src.includes("&exp=${exp}&sig=${sig}"));
    const confirm = read("src/pages/api/auth/confirm.js");
    assert.ok(confirm.includes("if (confirmLinkProblem({ type, tokenHash, exp, sig })) return null;"));
    assert.ok(confirm.includes('name="exp"') && confirm.includes('name="sig"'));
    return;
  }
  const now = Date.now();
  const url = new URL(buildConfirmUrl("recovery", "a".repeat(40), now));
  const params = { type: "recovery", tokenHash: "a".repeat(40), exp: url.searchParams.get("exp"), sig: url.searchParams.get("sig") };
  assert.equal(confirmLinkProblem(params, now), null);
  assert.equal(confirmLinkProblem(params, now + LINK_LIFETIME_MS.recovery + 1000), "expired");
  assert.equal(confirmLinkProblem({ ...params, exp: String(Number(params.exp) + 86400) }, now), "invalid");
});

test("replies keep the reference, are bounded and permission-checked", () => {
  const src = read("src/pages/api/admin/messages.js");
  assert.ok(src.includes('requireApiPermission(req, res, ["contacts.reply", "contacts.edit"])'));
  assert.ok(src.includes('"client_message" : "contact_reply"') && src.includes("replyTo: teamInbox"));
  assert.ok(src.includes("text.length > 10000"));
  assert.ok(src.includes("!base.includes(message.reference)"), "reference is forced into the subject");
  const sql = read("supabase/migrations/20261230_contact_replies.sql");
  assert.match(sql, /on delete cascade/);
  assert.match(sql, /enable row level security/);
  assert.match(sql, /'new', 'reviewed', 'replied', 'archived'/);
  assert.ok(read("src/lib/rbac.js").includes('"reply"'));
});

test("every admin pop-up has an x close button, Escape and click-outside", () => {
  const modal = read("src/components/admin/AdminModal.jsx");
  assert.ok(modal.includes('aria-label="Close"') && modal.includes('event.key === "Escape"') && modal.includes("event.target === event.currentTarget"));
  for (const f of ["src/components/admin/CmsListPage.jsx", "src/pages/admin/applications.jsx", "src/pages/admin/staff.jsx", "src/pages/admin/messages.jsx"]) {
    const src = read(f);
    assert.ok(src.includes("<AdminModal"), `${f} uses AdminModal`);
    assert.ok(!src.includes('className="ojt-cms-modal" role="dialog"'), `${f} has no hand-rolled dialog`);
  }
});

test("profile photo: uploadable by any staff, shown in the admin shell", () => {
  assert.ok(UPLOAD_FOLDERS.includes("avatars"));
  assert.ok(read("src/pages/admin/profile.jsx").includes('folder: "avatars"'));
  const layout = read("src/components/admin/AdminLayout.jsx");
  assert.ok(layout.includes("<AdminUserChip me={me} compact />") && layout.includes("<AdminUserChip me={me} onNavigate={closeMenu} />"));
  assert.ok(read("src/components/admin/AdminAvatar.jsx").includes("https:\\/\\/"), "only https or site images");
});

test("blog: many categories in the admin, a filter on the Blog page", () => {
  assert.ok(POST_CATEGORIES.length >= 8);
  for (const p of posts) assert.ok(POST_CATEGORIES.includes(p.category), p.slug);
  assert.ok(read("src/pages/blog/index.jsx").includes('aria-label="Filter articles by category"'));
});

test("admin motion respects reduced motion; panels space their contents", () => {
  const css = read("src/styles/site/_admin.scss");
  assert.ok(css.includes("@media (prefers-reduced-motion: no-preference)"));
  assert.ok(css.includes("@keyframes ojt-admin-rise"));
  assert.match(css, /\.ojt-cms-panel \{\n  display: grid;\n  gap: 18px;/);
});

test("enquiries list has a direct Email action that opens the compose box", () => {
  const page = read("src/pages/admin/messages.jsx");
  assert.ok(page.includes("focusReply: true") && page.includes(">Email</button>"), "Email button on each row");
  assert.ok(page.includes("ref={replyRef}") && page.includes("box.focus("), "focuses the message box");
  assert.ok(page.includes("Write email"), "compose shortcut inside the conversation");
});

test("call booking links: client details filled in, only valid Cal.com links", () => {
  const url = new URL(calBookingUrl("johnokyere/15m", { name: "Ama Mensah", email: "ama@example.org", notes: "Ref OJT-MSG-1" }));
  assert.equal(url.origin + url.pathname, "https://cal.com/johnokyere/15m");
  assert.equal(url.searchParams.get("name"), "Ama Mensah");
  assert.equal(url.searchParams.get("email"), "ama@example.org");
  assert.equal(url.searchParams.get("notes"), "Ref OJT-MSG-1");
  assert.equal(calBookingUrl("https://evil.example/x"), "", "only a Cal.com username/event");
  assert.equal(calBookingUrl("../x"), "");
  assert.ok(cleanCallInvite({ name: "A", email: "a@b.co" }).error);
  assert.ok(cleanCallInvite({ name: "Ama", email: "not-an-email" }).error);
  assert.ok(cleanCallInvite({ name: "Ama", email: "a@b.co", reference: "<script>" }).error);
  assert.deepEqual(cleanCallInvite({ name: " Ama ", email: "A@B.co", note: " hi ", reference: "OJT-MSG-1" }), { name: "Ama", email: "a@b.co", note: "hi", reference: "OJT-MSG-1" });
});

test("call invitation: staff-only, cross-site refused, rate limited, company template", () => {
  const api = read("src/pages/api/admin/bookings.js");
  assert.ok(api.includes('requireApiPermission(req, res, ["contacts.reply", "contacts.edit"])'));
  assert.ok(api.includes("isCrossSiteWrite(req)") && api.includes("inviteLimiter.consume"));
  assert.ok(api.includes('templateKey: "call_invitation"') && api.includes("signature:"));
  const out = renderEmailTemplate(DEFAULT_EMAIL_TEMPLATES.call_invitation, { user_name: "Ama", reference_suffix: " [OJT-MSG-1]", message_reference: "OJT-MSG-1", message_body: "See you soon", action_url: "https://cal.com/johnokyere/15m?name=Ama" });
  assert.equal(out.subject, "Book a call with OKYERE JAY TECHNOLOGIES [OJT-MSG-1]");
  assert.ok(out.html.includes("Choose a time") && out.html.includes("https://cal.com/johnokyere/15m?name=Ama"));
  const page = read("src/pages/admin/bookings.jsx");
  assert.ok(page.includes("Book a call with a client") && page.includes("Email booking link") && page.includes("Book it myself on Cal.com"));
  assert.ok(read("src/pages/admin/messages.jsx").includes("/admin/bookings?"), "Book a call from an enquiry");
});

test("direct booking: Cal.com key stays on the server; slot validated; staff-only", () => {
  const lib = read("src/lib/calApi.js");
  assert.ok(lib.includes("process.env.CAL_API_KEY") && lib.includes("AbortSignal.timeout"));
  for (const f of ["src/pages/admin/bookings.jsx", "src/pages/admin/messages.jsx", "src/lib/calBooking.js"]) {
    assert.ok(!read(f).includes("CAL_API_KEY") && !/from "@\/lib\/calApi"/.test(read(f)), `${f} must not touch the API key`);
  }
  const api = read("src/pages/api/admin/bookings.js");
  assert.ok(api.includes("createCalBooking") && api.includes("at < Date.now()"), "past or malformed times refused");
  assert.ok(/req\.query\.slots[\s\S]{0,120}requireApiPermission\(req, res, \["contacts\.reply", "contacts\.edit"\]\)/.test(api), "slots are staff-only");
});
