#!/usr/bin/env node
/**
 * Browser check for the header: desktop mega menu and mobile drawer, mouse and keyboard.
 * Run `pnpm build` first. Screenshots of the open states go to .screenshots/.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { launchBrowser } from "./lib/browser.mjs";
import { startServer } from "./lib/server.mjs";

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const checks = [];
const expect = (label, actual, expected) =>
  checks.push({ label, ok: JSON.stringify(actual) === JSON.stringify(expected), actual, expected });

mkdirSync(".screenshots", { recursive: true });
const { base, stop } = await startServer();
const page = await launchBrowser();
try {
  // Desktop mega menu
  await page.viewport(1440, 900);
  await page.goto(`${base}/`);
  await wait(500);
  const menu = `(() => {
    const button = document.querySelector('.ojt-nav button[aria-controls]');
    const panel = document.querySelector('.ojt-nav__panel');
    return {
      expanded: button.getAttribute('aria-expanded'),
      panelVisible: !panel.hidden && panel.offsetHeight > 0,
      links: panel.querySelectorAll('a').length,
      focusOnButton: document.activeElement === button,
    };
  })()`;
  expect("menu starts closed", (await page.evaluate(menu)).panelVisible, false);
  await page.evaluate(`document.querySelector('.ojt-nav button[aria-controls]').focus()`);
  await page.press("Enter");
  await wait(300);
  let m = await page.evaluate(menu);
  expect("Enter opens the services menu with 10 services + All services", [m.expanded, m.panelVisible, m.links], ["true", true, 11]);
  writeFileSync(".screenshots/header-mega-light.png", await page.screenshot());
  await page.press("Escape");
  await wait(200);
  m = await page.evaluate(menu);
  expect("Escape closes it and returns focus to the button", [m.expanded, m.panelVisible, m.focusOnButton], ["false", false, true]);

  // Company dropdown (any menu other than Services)
  const company = `(() => {
    const button = [...document.querySelectorAll('.ojt-nav button[aria-controls]')].find((b) => b.textContent.trim() === 'Company');
    if (!button) return null;
    const panel = button.parentElement.querySelector('.ojt-nav__panel');
    return {
      expanded: button.getAttribute('aria-expanded'),
      visible: !panel.hidden && panel.offsetHeight > 0,
      links: [...panel.querySelectorAll('a')].map((a) => a.getAttribute('href')),
      focusOnButton: document.activeElement === button,
      servicesClosed: document.querySelector('.ojt-nav__panel').hidden,
    };
  })()`;
  expect("Company menu exists", (await page.evaluate(company)) !== null, true);
  await page.evaluate(`[...document.querySelectorAll('.ojt-nav button[aria-controls]')].find((b) => b.textContent.trim() === 'Company').focus()`);
  await page.press("Enter");
  await wait(250);
  let c = await page.evaluate(company);
  expect("Enter opens the Company menu and only that menu", [c.expanded, c.visible, c.servicesClosed], ["true", true, true]);
  expect("Company menu starts with About us", c.links[0], "/about");
  await page.press("Escape");
  await wait(200);
  c = await page.evaluate(company);
  expect("Escape closes the Company menu and refocuses its button", [c.expanded, c.visible, c.focusOnButton], ["false", false, true]);

  // Mobile drawer
  await page.viewport(390, 844, true);
  await page.goto(`${base}/`);
  await wait(500);
  const drawer = `(() => {
    const d = document.querySelector('.ojt-drawer');
    return {
      open: !d.hidden,
      locked: document.documentElement.classList.contains('ojt-scroll-locked'),
      focusInside: d.contains(document.activeElement),
      focusOnBurger: document.activeElement === document.querySelector('.ojt-header__burger'),
      burgerVisible: (() => { const r = document.querySelector('.ojt-header__burger').getBoundingClientRect(); return r.right <= window.innerWidth && r.width > 0; })(),
    };
  })()`;
  expect("burger button is fully on screen", (await page.evaluate(drawer)).burgerVisible, true);
  await page.evaluate(`document.querySelector('.ojt-header__burger').click()`);
  await wait(400);
  let d = await page.evaluate(drawer);
  expect("burger opens the drawer, locks scroll, moves focus inside", [d.open, d.locked, d.focusInside], [true, true, true]);
  for (let i = 0; i < 20; i += 1) await page.press("Tab");
  expect("Tab keeps focus trapped in the drawer", (await page.evaluate(drawer)).focusInside, true);
  for (let i = 0; i < 5; i += 1) await page.press("Tab", { shift: true });
  expect("Shift+Tab keeps focus trapped too", (await page.evaluate(drawer)).focusInside, true);
  await page.evaluate(`document.querySelector('.ojt-drawer__link[aria-expanded]').click()`);
  await wait(200);
  writeFileSync(".screenshots/header-drawer-light.png", await page.screenshot());
  await page.press("Escape");
  await wait(300);
  d = await page.evaluate(drawer);
  expect("Escape closes the drawer, unlocks scroll, refocuses the burger", [d.open, d.locked, d.focusOnBurger], [false, false, true]);

  // Regression: after scrolling, the frosted header must not clip the fixed drawer to the header
  // bar (backdrop-filter on the header made it the containing block for the drawer).
  await page.evaluate("window.scrollTo(0, 900)");
  await wait(400);
  await page.evaluate(`document.querySelector('.ojt-header__burger').click()`);
  await wait(500);
  const fill = await page.evaluate(`(() => {
    const r = document.querySelector('.ojt-drawer').getBoundingClientRect();
    const hit = document.elementFromPoint(window.innerWidth / 2, window.innerHeight / 2);
    return { height: Math.round(r.height), viewport: window.innerHeight, centreInDrawer: document.querySelector('.ojt-drawer').contains(hit) };
  })()`);
  expect("after scrolling, the drawer fills the viewport and sits on top", [fill.height >= fill.viewport - 1, fill.centreInDrawer], [true, true]);
  await page.press("Escape");
  await wait(300);

  expect("no console errors", page.consoleErrors, []);
} finally {
  await page.close();
  stop();
}

for (const check of checks) {
  const detail = check.ok ? "" : `  (got ${JSON.stringify(check.actual)}, expected ${JSON.stringify(check.expected)})`;
  console.log(`${check.ok ? "PASS" : "FAIL"}  ${check.label}${detail}`);
}
if (checks.some((check) => !check.ok)) process.exitCode = 1;
