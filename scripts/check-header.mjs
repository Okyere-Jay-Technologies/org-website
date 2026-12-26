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
