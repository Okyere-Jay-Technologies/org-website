#!/usr/bin/env node
/**
 * Browser check for homepage behavior. Run `pnpm build` first.
 * - The featured-services column stays pinned while its panels scroll, and highlights the panel in view.
 * - No horizontal overflow at desktop, tablet or mobile widths.
 * - Every image has loaded with a non-zero size once scrolled into view.
 */
import { launchBrowser } from "./lib/browser.mjs";
import { startServer } from "./lib/server.mjs";

const checks = [];
const expect = (label, ok, detail = "") => checks.push({ label, ok, detail });
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const { base, stop } = await startServer();
const page = await launchBrowser();
try {
  await page.viewport(1440, 900);
  await page.goto(`${base}/`);
  const tops = [];
  const slugs = await page.evaluate(`[...document.querySelectorAll(".ojt-featured__panel")].map((el) => el.dataset.slug)`);
  expect("featured services render", slugs.length >= 3, slugs.join(", "));
  const sectionOrderOk = await page.evaluate(`(() => {
    const intro = document.querySelector(".ojt-intro");
    const logos = document.querySelector(".ojt-logos");
    if (!intro || !logos) return false;
    return Boolean(intro.compareDocumentPosition(logos) & Node.DOCUMENT_POSITION_FOLLOWING);
  })()`);
  expect("clients and partners strip follows Who we are", sectionOrderOk);
  for (const slug of slugs.slice(0, 3)) {
    await page.evaluate(
      `window.scrollTo(0, document.getElementById('featured-${slug}').getBoundingClientRect().top + window.scrollY - 200)`,
    );
    await wait(500);
    const state = await page.evaluate(`({
      top: Math.round(document.querySelector('.ojt-featured__aside').getBoundingClientRect().top),
      active: document.querySelector('.ojt-featured__nav a.is-active')?.getAttribute('href'),
    })`);
    tops.push(state.top);
    expect(`featured nav highlights ${slug}`, state.active === `#featured-${slug}`, state.active);
  }
  expect("featured column stays pinned while scrolling", tops.slice(1).every((top) => top > 0 && top === tops[1]), tops.join(", "));

  for (const width of [1440, 1024, 768, 390]) {
    await page.viewport(width, 900, width < 768);
    await page.goto(`${base}/`);
    await wait(300);
    const overflow = await page.evaluate("document.documentElement.scrollWidth - window.innerWidth");
    expect(`no horizontal overflow at ${width}px`, overflow <= 0, `${overflow}px`);
  }

  await page.viewport(1440, 900);
  await page.goto(`${base}/`);
  const broken = await page.evaluate(`(async () => {
    // Wait for hydration first: changing img.loading before React hydrates (slow under next dev)
    // makes React report a server/client mismatch that this check itself caused.
    for (let i = 0; i < 200 && !window.__NEXT_HYDRATED; i += 1) await new Promise((r) => setTimeout(r, 100));
    document.querySelectorAll('img[loading="lazy"]').forEach((img) => { img.loading = "eager"; });
    await Promise.race([
      Promise.all([...document.images].map((img) => img.decode().catch(() => null))),
      new Promise((r) => setTimeout(r, 10000)),
    ]);
    return [...document.images].filter((img) => !img.complete || img.naturalWidth === 0).map((img) => img.getAttribute('src'));
  })()`);
  expect("all images load", broken.length === 0, broken.join(", "));
  expect("no console errors", page.consoleErrors.length === 0, page.consoleErrors.join(" | "));
} finally {
  await page.close();
  stop();
}

for (const check of checks) console.log(`${check.ok ? "PASS" : "FAIL"}  ${check.label}${check.ok ? "" : `  (${check.detail})`}`);
if (checks.some((check) => !check.ok)) process.exitCode = 1;
