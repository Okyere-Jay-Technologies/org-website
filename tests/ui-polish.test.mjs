import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), "utf8");

test("WhatsApp button is reachable by keyboard and screen readers, with the filled glyph", () => {
  const src = read("src/components/ui/WhatsAppButton.jsx");
  assert.ok(!/aria-hidden="true"\s*\n?\s*tabIndex/.test(src) && !src.includes("tabIndex={-1}"), "button must not be hidden from AT or keyboard");
  assert.match(src, /aria-label="Chat with us on WhatsApp/);
  assert.match(src, /fill="currentColor"/);
  assert.match(src, /rel="noopener noreferrer"/);
});

test("floating buttons share one stack and lift above the cookie banner", () => {
  const css = read("src/styles/site/_layout.scss");
  for (const sel of [".ojt-scroll-top", ".ojt-whatsapp"]) {
    const block = css.slice(css.indexOf(`${sel} {`), css.indexOf("}", css.indexOf(`${sel} {`)));
    assert.match(block, /var\(--ojt-cookie-offset, 0px\)/, `${sel} must account for the cookie banner`);
  }
  assert.match(read("src/components/ui/CookieConsent.jsx"), /--ojt-cookie-offset/);
});

test("count-up keeps the real value in server HTML and for screen readers, and respects reduced motion", () => {
  const src = read("src/components/ui/CountUp.jsx");
  assert.match(src, /useState\(text\)/, "initial render must be the final value");
  assert.match(src, /prefers-reduced-motion: reduce/);
  assert.match(src, /ojt-visually-hidden">\{text\}/);
});

test("all decorative motion lives behind prefers-reduced-motion: no-preference", () => {
  const css = read("src/styles/site/_motion.scss");
  const motionBlock = css.slice(css.indexOf("@media (prefers-reduced-motion: no-preference)"), css.indexOf("@media (prefers-reduced-motion: reduce)"));
  for (const anim of ["ojt-pulse", "ojt-pop", "ojt-draw"]) {
    assert.ok(motionBlock.includes(anim), `${anim} must only run when motion is allowed`);
  }
});

test("the hero has no practice-areas stat card", () => {
  const hero = read("src/components/home/Hero.jsx");
  assert.ok(!hero.includes("ojt-hero__card"), "card removed from the hero");
  assert.ok(!hero.includes("Practice areas"));
  assert.ok(!read("src/styles/site/_home.scss").includes("&__card-value"));
});

test("no next/image preloads: above-the-fold images use fetchPriority instead", () => {
  for (const f of ["src/components/home/Hero.jsx", "src/components/ui/PageHero.jsx", "src/pages/blog/[slug].jsx", "src/pages/projects/[slug].jsx"]) {
    const src = read(f);
    assert.ok(!/^\s*priority\s*$/m.test(src), `${f} still preloads with priority`);
    assert.match(src, /fetchPriority="high"/, `${f} fetches its hero image first`);
  }
  const logo = read("src/components/ui/Logo.jsx");
  assert.ok(!logo.includes("priority={priority}"), "logo variants are not preloaded");
  assert.match(logo, /ojt-logo__img--dark"[\s\S]*?loading="lazy"/, "hidden dark logo is lazy");
});

test("hero: no location line, and a modest gap under the fixed header", () => {
  const hero = read("src/components/home/Hero.jsx");
  assert.ok(!hero.includes("ojt-hero__meta") && !hero.includes("Technology solutions and consulting from"));
  const css = read("src/styles/site/_home.scss");
  assert.ok(!css.includes("&__meta"));
  assert.match(css, /padding-top: calc\(var\(--header-height\) \+ clamp\(1\.75rem, 1rem \+ 2\.5vw, 3rem\)\);/);
});
