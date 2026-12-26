#!/usr/bin/env node
/**
 * Browser check for the gallery: filters, and the image viewer by keyboard.
 * Run `pnpm build` first.
 */
import { launchBrowser } from "./lib/browser.mjs";
import { startServer } from "./lib/server.mjs";

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const checks = [];
const expect = (label, actual, expected) =>
  checks.push({ label, ok: JSON.stringify(actual) === JSON.stringify(expected), actual, expected });

const state = `(() => {
  const dialog = document.querySelector('.ojt-lightbox [role="dialog"]');
  return {
    open: Boolean(dialog),
    count: document.querySelector('.ojt-lightbox__count')?.textContent ?? null,
    focusInside: dialog ? dialog.contains(document.activeElement) : false,
    locked: document.documentElement.classList.contains('ojt-scroll-locked'),
    focusedLabel: document.activeElement?.getAttribute('aria-label') ?? null,
  };
})()`;

const { base, stop } = await startServer();
const page = await launchBrowser();
try {
  await page.viewport(1440, 900);
  await page.goto(`${base}/gallery`);
  await wait(500);

  const total = await page.evaluate("document.querySelectorAll('.ojt-gallery__item').length");
  await page.evaluate(`[...document.querySelectorAll('.ojt-filters__btn')].find((b) => b.textContent === 'Team').click()`);
  await wait(200);
  const team = await page.evaluate(`({
    shown: document.querySelectorAll('.ojt-gallery__item').length,
    pressed: [...document.querySelectorAll('.ojt-filters__btn[aria-pressed="true"]')].map((b) => b.textContent),
  })`);
  expect("the Team filter narrows the grid and is the only pressed filter", [team.shown < total, team.pressed], [true, ["Team"]]);
  await page.evaluate(`[...document.querySelectorAll('.ojt-filters__btn')].find((b) => b.textContent === 'All').click()`);
  await wait(200);

  await page.evaluate("document.querySelector('.ojt-gallery__button').focus()");
  await page.press("Enter");
  await wait(400);
  let s = await page.evaluate(state);
  expect("Enter opens the viewer on the first image with focus inside and scroll locked", [s.open, s.count, s.focusInside, s.locked], [true, `1 of ${total}`, true, true]);

  await page.press("ArrowRight");
  await wait(200);
  expect("ArrowRight shows the next image", (await page.evaluate(state)).count, `2 of ${total}`);
  await page.press("ArrowLeft");
  await page.press("ArrowLeft");
  await wait(200);
  expect("ArrowLeft wraps around to the last image", (await page.evaluate(state)).count, `${total} of ${total}`);

  for (let i = 0; i < 6; i += 1) await page.press("Tab");
  expect("Tab keeps focus inside the viewer", (await page.evaluate(state)).focusInside, true);

  await page.press("Escape");
  await wait(300);
  s = await page.evaluate(state);
  expect("Escape closes the viewer, unlocks scroll and refocuses the image button", [s.open, s.locked, s.focusedLabel?.startsWith("Open image")], [false, false, true]);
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
