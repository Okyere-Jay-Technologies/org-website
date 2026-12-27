import { test } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { readFileSync } from "node:fs";
import { formatBookingTime, parseCalEvent, verifyCalSignature } from "../src/lib/booking.js";
import { mergeSettings, normalizeSetting } from "../src/lib/siteSettings.js";
import { teamLinksFromRow, validateTeamPayload } from "../src/lib/teamProfile.js";
import { socialLinks } from "../src/data/site.js";

const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), "utf8");
const sign = (body, secret) => createHmac("sha256", secret).update(body).digest("hex");

test("Cal.com signatures: valid accepted; tampered, wrong secret or missing rejected", () => {
  const body = JSON.stringify({ triggerEvent: "BOOKING_CREATED", payload: { uid: "abc" } });
  const secret = "s3cret-value";
  assert.equal(verifyCalSignature(body, sign(body, secret), secret), true);
  assert.equal(verifyCalSignature(`${body} `, sign(body, secret), secret), false);
  assert.equal(verifyCalSignature(body, sign(body, "other"), secret), false);
  assert.equal(verifyCalSignature(body, undefined, secret), false);
  assert.equal(verifyCalSignature(body, sign(body, secret), ""), false);
  assert.equal(verifyCalSignature(body, "not-hex", secret), false);
});

test("Cal.com events map to booking rows; other events are ignored", () => {
  const parsed = parseCalEvent({
    triggerEvent: "BOOKING_CREATED",
    payload: {
      uid: "u1",
      title: "Quick Chat between OJT and Ama",
      startTime: "2027-01-05T10:00:00Z",
      endTime: "2027-01-05T10:15:00Z",
      attendees: [{ name: "Ama", email: "AMA@Example.org", timeZone: "Africa/Accra" }],
      additionalNotes: "Cloud migration",
      location: "integrations:google:meet",
    },
  });
  assert.equal(parsed.row.status, "confirmed");
  assert.equal(parsed.row.attendee_email, "ama@example.org");
  assert.equal(parsed.row.start_time, "2027-01-05T10:00:00.000Z");
  assert.equal(parseCalEvent({ triggerEvent: "BOOKING_CANCELLED", payload: { uid: "u1" } }).row.status, "cancelled");
  // A moved call is live at its new time; only the replaced slot becomes "rescheduled".
  const moved = parseCalEvent({ triggerEvent: "BOOKING_RESCHEDULED", payload: { uid: "u2", rescheduleUid: "u1" } });
  assert.equal(moved.row.status, "confirmed");
  assert.equal(moved.kind, "rescheduled");
  assert.equal(moved.rescheduledFrom, "u1");
  assert.equal(parseCalEvent({ triggerEvent: "PING", payload: {} }), null);
  assert.equal(parseCalEvent({ triggerEvent: "BOOKING_CREATED", payload: {} }), null);
  assert.match(formatBookingTime("2027-01-05T10:00:00Z"), /2027/);
});

test("webhook route verifies signatures on the raw body and caps its size", () => {
  const src = read("src/pages/api/webhooks/cal.js");
  assert.match(src, /bodyParser: false/);
  assert.match(src, /verifyCalSignature\(raw, req\.headers\["x-cal-signature-256"\]/);
  assert.match(src, /MAX_BODY/);
  assert.match(src, /CAL_WEBHOOK_SECRET/);
});

test("company settings: valid values normalised, unsafe ones rejected", () => {
  assert.deepEqual(normalizeSetting("phone", { display: "+233 591 518 686" }).value, { display: "+233 591 518 686", href: "tel:+233591518686" });
  assert.equal(normalizeSetting("email", "not-an-email").ok, false);
  assert.equal(normalizeSetting("socials", { linkedin: "javascript:alert(1)" }).ok, false);
  assert.equal(normalizeSetting("socials", { linkedin: "http://linkedin.com/x" }).ok, false);
  assert.equal(normalizeSetting("socials", { linkedin: "https://www.linkedin.com/company/ojt", evil: "https://x" }).value.evil, undefined);
  assert.equal(normalizeSetting("message", "<script>x</script>").ok, false);
  assert.equal(normalizeSetting("retentionDays", 1).ok, false, "non-editable keys are refused");
  assert.equal(normalizeSetting("booking", { enabled: true, calLink: "https://cal.com/ojt/15min" }).value.calLink, "ojt/15min");
  assert.equal(normalizeSetting("booking", { enabled: true, calLink: "../../evil" }).ok, false);
  assert.equal(normalizeSetting("hours", { days: "", time: "9-5", verified: true }).value.verified, false, "hours need days and time to show");
  const merged = mergeSettings({ email: "a@b.co", tagline: "t" }, [{ key: "email", value: "c@d.co" }, { key: "evil", value: 1 }]);
  assert.equal(merged.email, "c@d.co");
  assert.equal(merged.evil, undefined);
});

test("team profile links must be https and emails valid", () => {
  assert.equal(validateTeamPayload({ linkedin_url: "javascript:alert(1)" }), "Profile links must start with https://");
  assert.equal(validateTeamPayload({ email: "nope" }) !== null, true);
  const ok = { linkedin_url: " https://linkedin.com/in/x ", email: "A@B.CO", website_url: "" };
  assert.equal(validateTeamPayload(ok), null);
  assert.equal(ok.linkedin_url, "https://linkedin.com/in/x");
  assert.equal(ok.email, "a@b.co");
  assert.equal(ok.website_url, null);
  assert.deepEqual(teamLinksFromRow({ email: null, x_url: "https://x.com/a" }).socials.x, "https://x.com/a");
});

test("social links: only https entries render, in a fixed order, with a brand logo each", () => {
  const links = socialLinks({ github: "https://github.com/a", linkedin: "https://linkedin.com/b", x: "", facebook: "javascript:1" });
  assert.deepEqual(links.map((l) => l.key), ["linkedin", "github"]);
  assert.deepEqual(socialLinks([{ icon: "x", url: "https://x.com/a" }]).map((l) => l.key), ["x"]);
  const brands = read("src/components/ui/BrandIcon.jsx");
  for (const key of ["linkedin", "x", "facebook", "instagram", "youtube", "tiktok", "github"]) assert.match(brands, new RegExp(`\\n  ${key}: \\{ label: "[^"]+", d: "M`), key);
});

test("Cal.com embed: lazy, scoped CSP, listed in the privacy policy; footer band removed", () => {
  const booking = read("src/components/ui/Booking.jsx");
  assert.match(booking, /\{open && <BookingWindow/, "the modal mounts the calendar only once opened");
  const embed = read("src/components/ui/CalEmbed.jsx");
  assert.match(embed, /IntersectionObserver/, "calendar loads only near the screen");
  assert.match(embed, /https:\/\/app\.cal\.com\/embed\/embed\.js/);
  assert.match(booking, /showModal\(\)/);
  const footer = read("src/components/layout/Footer.jsx");
  assert.doesNotMatch(footer, /Let&rsquo;s build something|ojt-footer__band/, "footer CTA band removed");
  const config = read("next.config.js");
  assert.match(config, /frame-src https:\/\/challenges\.cloudflare\.com https:\/\/cal\.com https:\/\/app\.cal\.com/);
  assert.match(config, /script-src[^\n]*https:\/\/app\.cal\.com`/, "only the Cal.com embed origin is added to script-src");
  assert.doesNotMatch(config, /script-src[^\n]*https:\/\/\*\.cal\.com/);
  const privacy = read("src/pages/privacy.jsx");
  assert.match(privacy, /Cal\.com, Inc\./);
});

test("users and revalidate APIs use RBAC permissions, not a fixed role list (super_admin must pass)", () => {
  for (const file of ["src/pages/api/admin/users.js", "src/pages/api/revalidate.js"]) {
    const src = read(file);
    assert.doesNotMatch(src, /getAdminSession\(req, res, \[/, `${file} must not gate on a hard-coded role list`);
    assert.match(src, /requireApiPermission\(/, `${file} must use requireApiPermission`);
  }
});

test("compiled site CSS has no byte-order mark (Turbopack production build rejects it)", async () => {
  const { createRequire } = await import("node:module");
  const require = createRequire(import.meta.url);
  const sass = require("sass");
  const nextConfig = require("../next.config.js");
  const { css } = sass.compile(new URL("../src/styles/main.scss", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1"), {
    style: "compressed",
    charset: nextConfig.sassOptions?.charset,
    silenceDeprecations: ["import"],
    logger: sass.Logger.silent,
  });
  assert.notEqual(css.charCodeAt(0), 0xfeff, "main.scss compiles with a BOM; keep sassOptions.charset = false");
  assert.doesNotMatch(css.slice(0, 20), /@charset/);
});

test("email template previews and test sends have a sample value for every booking placeholder", () => {
  const src = read("src/pages/api/admin/email-templates.js");
  for (const key of ["booking_status", "booking_status_lower", "booking_time", "booking_location"]) {
    assert.match(src, new RegExp(`\\b${key}: "`), `SAMPLE_VARS is missing ${key}`);
  }
});

test("Cal webhook logs one structured line per outcome without personal data", () => {
  const src = read("src/pages/api/webhooks/cal.js");
  for (const outcome of ["not_configured", "bad_signature", "bad_json", "ignored", "processed"]) {
    assert.match(src, new RegExp(`logOutcome\\("${outcome}"`), `missing log for ${outcome}`);
  }
  assert.doesNotMatch(src, /logOutcome\([^)]*attendee_(email|name)/, "webhook logs must not include attendee details");
});

test("admin shell: pinned desktop sidebar and an accessible mobile drawer", () => {
  const jsx = read("src/components/admin/AdminLayout.jsx");
  const scss = read("src/styles/site/_admin.scss");
  assert.match(jsx, /lockScroll\(\)/, "drawer must lock page scroll");
  assert.match(jsx, /unlockScroll\(\)/, "drawer must unlock page scroll on close");
  assert.match(jsx, /event\.key === "Escape"/, "Escape must close the drawer");
  assert.match(jsx, /aria-expanded=\{menuOpen\}/);
  assert.match(jsx, /routeChangeStart/, "drawer closes on navigation");
  assert.match(jsx, /ojt-admin-backdrop/);
  assert.match(scss, /position: sticky;\s*top: 0;[\s\S]*?border-right/, "desktop sidebar must be sticky");
  assert.match(scss, /&__nav \{[\s\S]*?overflow-y: auto/, "only the link list scrolls");
  assert.match(scss, /\.ojt-admin-main \{\s*min-width: 0;/, "main column must not overflow the grid");
});

test("legacy settings screen never offers a downgrade for roles it cannot set", () => {
  const src = read("src/pages/admin/settings.jsx");
  assert.match(src, /Object\.values\(ROLES\)\.includes\(u\.role\)/);
  assert.match(src, /Manage in Staff/);
});

test("repository methods that return a Supabase query are async, so .catch() works on them", () => {
  const src = readFileSync(new URL("../src/lib/supabase/cms.js", import.meta.url), "utf8");
  // A method like `upsert: (row) =>\n    db().from(...)` returns a bare query builder: awaitable but with no .catch().
  const bare = [...src.matchAll(/^\s+(\w+): \([^)]*\) =>\s*\n\s*db\(\)/gm)].map((m) => m[1]);
  assert.deepEqual(bare, [], `non-async repository methods: ${bare.join(", ")}`);
  assert.match(src, /upsert: async \(row\) =>\s*\n\s*db\(\)\.from\("bookings"\)/);
});
