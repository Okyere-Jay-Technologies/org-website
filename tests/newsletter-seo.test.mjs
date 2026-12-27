import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { cleanCampaign, cleanSubscribe, POPUP_SKIP_PATHS } from "../src/lib/newsletterShared.js";
import { confirmUrl, newsletterLinkProblem, oneClickUrl, unsubscribeUrl } from "../src/lib/newsletter.js";
import { DEFAULT_EMAIL_TEMPLATES, renderEmailTemplate } from "../src/lib/email/templates.js";
import { site } from "../src/data/site.js";

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const env = { AUTH_LINK_SECRET: "test-secret-for-links", NEXT_PUBLIC_SITE_URL: "https://www.okyerejayconsult.tech" };
const ID = "3f1c2a4b-5d6e-4f70-8a9b-0c1d2e3f4a5b";
const params = (url) => Object.fromEntries(new URL(url).searchParams);

test("newsletter sign-up needs a valid email, a topic and explicit consent", () => {
  assert.ok(cleanSubscribe({ email: "bad", consent: true }).error);
  assert.ok(cleanSubscribe({ email: "a@b.co", topics: [], consent: true }).error);
  assert.ok(cleanSubscribe({ email: "a@b.co" }).error, "no consent, no subscription");
  assert.deepEqual(cleanSubscribe({ email: " A@B.co ", name: "Ama<b>", topics: ["jobs", "jobs", "evil"], consent: true }), { email: "a@b.co", name: "Ama b", topics: ["jobs"] });
});

test("campaigns: https button links only, label required with a link", () => {
  assert.ok(cleanCampaign({ subject: "Hi", body: "Body", actionUrl: "javascript:alert(1)", actionLabel: "x" }).error);
  assert.ok(cleanCampaign({ subject: "Hi", body: "Body", actionUrl: "https://x.org" }).error);
  assert.equal(cleanCampaign({ subject: "Hi", body: "Body", topic: "nope" }).topic, "all");
});

test("signed newsletter links: valid, tamper-proof, confirm links expire", () => {
  const now = Date.parse("2026-12-27T12:00:00Z");
  const confirm = params(confirmUrl(ID, now, env));
  assert.equal(newsletterLinkProblem(confirm, now, env), null);
  assert.equal(newsletterLinkProblem(confirm, now + 8 * 86_400_000, env), "expired");
  assert.equal(newsletterLinkProblem({ ...confirm, id: "3f1c2a4b-5d6e-4f70-8a9b-0c1d2e3f4a5c" }, now, env), "invalid");
  assert.equal(newsletterLinkProblem({ ...confirm, action: "unsubscribe" }, now, env), "invalid", "a confirm signature cannot unsubscribe");
  const unsub = params(unsubscribeUrl(ID, env));
  assert.equal(newsletterLinkProblem(unsub, now + 10 * 365 * 86_400_000, env), null, "unsubscribe links never expire");
  assert.equal(newsletterLinkProblem({ ...unsub, sig: "x" }, now, env), "invalid");
  assert.ok(oneClickUrl(ID, env).startsWith("https://www.okyerejayconsult.tech/api/newsletter/manage?"));
});

test("newsletter API: double opt-in, honeypot, rate limits, uniform answer; manage is POST-only", () => {
  const api = read("src/pages/api/newsletter/subscribe.js");
  assert.ok(api.includes('status: "pending"') && api.includes('templateKey: "newsletter_confirm"'));
  assert.ok(api.includes("req.body?.company") && api.includes("ipLimiter.consume") && api.includes("emailLimiter.consume"));
  assert.ok(api.includes('existing?.status === "active"') && /return finish\(200, DONE\)/.test(api), "known addresses get the same answer");
  const manage = read("src/pages/api/newsletter/manage.js");
  assert.ok(manage.includes('req.method !== "POST"'));
});

test("newsletter emails carry unsubscribe link and List-Unsubscribe headers", () => {
  const out = renderEmailTemplate(DEFAULT_EMAIL_TEMPLATES.newsletter, { user_name: "Ama", subject: "Hiring", message_body: "News", action_label: "View the role", action_url: "https://www.okyerejayconsult.tech/careers/x", unsubscribe_url: "https://www.okyerejayconsult.tech/newsletter?action=unsubscribe&id=1&sig=2" });
  assert.equal(out.subject, "Hiring");
  assert.ok(out.html.includes(">Unsubscribe</a>") && out.html.includes("View the role"));
  const admin = read("src/pages/api/admin/newsletter.js");
  assert.ok(admin.includes('"List-Unsubscribe-Post": "List-Unsubscribe=One-Click"') && admin.includes("idempotencyKey: `nl:${campaign.id}:${sub.id}`"));
  assert.ok(admin.includes('requireApiPermission(req, res, "newsletter.send")') && admin.includes('requireApiPermission(req, res, "newsletter.delete")'));
});

test("CSV export neutralises spreadsheet formulas", async () => {
  const src = read("src/pages/api/admin/newsletter.js");
  assert.ok(src.includes("/^[=+\\-@\\t\\r]/.test(text)"));
});

test("pop-up stays off legal, booking and admin pages and waits for the cookie answer", () => {
  for (const path of ["/privacy", "/terms", "/admin/newsletter", "/login", "/book", "/newsletter"]) assert.ok(POPUP_SKIP_PATHS.some((re) => re.test(path)), path);
  assert.ok(!POPUP_SKIP_PATHS.some((re) => re.test("/")));
  const popup = read("src/components/ui/NewsletterPopup.jsx");
  assert.ok(popup.includes("ojt-cookie-consent") && popup.includes('aria-label="Close"') && popup.includes("Escape"));
});

test("SEO: regions in description, structured data and visible homepage section", () => {
  for (const region of ["Africa", "Europe", "Latin America", "United States"]) {
    assert.ok(site.regions.some((r) => r.name === region), region);
  }
  assert.match(site.description, /Africa, Europe, Latin America and the United States/);
  assert.ok(site.seoTitle.length <= 70);
  const seo = read("src/components/ui/Seo.jsx");
  for (const s of ["areaServed", "hasOfferCatalog", "contactPoint", '"@type": "WebSite"', '"@type": "JobPosting"', '"@type": "BreadcrumbList"', 'hrefLang="x-default"']) assert.ok(seo.includes(s), s);
  assert.ok(read("src/pages/index.js").includes("<GlobalReach regions={site.regions} />"));
  assert.ok(read("src/pages/careers/[slug].jsx").includes("jobPostingJsonLd(role, site, path)"));
  assert.ok(read("src/pages/sitemap.xml.js").includes("services.map("), "sitemap lists services from the content");
});
