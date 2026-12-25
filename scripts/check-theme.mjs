#!/usr/bin/env node
/**
 * Browser check for the theme system. Run `pnpm build` first.
 *
 * Verifies in a real headless browser that:
 *   1. a first visit renders light, even when the OS prefers dark,
 *   2. the toggle switches to dark and saves the choice,
 *   3. a full reload and another page open in dark *before* any content exists
 *      (no flash of the light theme),
 *   4. switching back to light persists too.
 *
 * Usage: node scripts/check-theme.mjs [pathA] [pathB]
 */
import { launchBrowser } from "./lib/browser.mjs";
import { startServer } from "./lib/server.mjs";

const [pathA = "/", pathB = "/about"] = process.argv.slice(2);

// Records the theme at the moment the app root is inserted, i.e. before first content paint.
const recordEarliestTheme = `
  window.__themeAtContent = null;
  new MutationObserver(function (records, observer) {
    if (document.getElementById("__next")) {
      window.__themeAtContent = document.documentElement.getAttribute("data-theme");
      observer.disconnect();
    }
  }).observe(document, { childList: true, subtree: true });
`;

const state = `({
  theme: document.documentElement.getAttribute("data-theme"),
  bodyDark: document.body.classList.contains("dark"),
  stored: localStorage.getItem("ojt-theme"),
  atContent: window.__themeAtContent,
  pressed: document.querySelector(".ojt-theme-toggle")?.getAttribute("aria-pressed") ?? null,
})`;

const checks = [];
function expect(label, actual, expected) {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  checks.push({ label, ok, actual, expected });
}

const { base, stop } = await startServer();
const page = await launchBrowser();
try {
  await page.send("Emulation.setEmulatedMedia", {
    features: [{ name: "prefers-color-scheme", value: "dark" }],
  });
  await page.addInitScript(recordEarliestTheme);
  await page.viewport(1366, 900);

  await page.goto(base + pathA);
  await new Promise((resolve) => setTimeout(resolve, 800));
  let s = await page.evaluate(state);
  expect("first visit is light (OS prefers dark)", [s.theme, s.bodyDark, s.stored], ["light", false, null]);
  expect("toggle reports not pressed", s.pressed, "false");

  await page.evaluate(`document.querySelector(".ojt-theme-toggle").click()`);
  await new Promise((resolve) => setTimeout(resolve, 200));
  s = await page.evaluate(state);
  expect("toggle switches to dark and saves it", [s.theme, s.bodyDark, s.stored, s.pressed], ["dark", true, "dark", "true"]);

  await page.goto(base + pathA);
  s = await page.evaluate(state);
  expect("reload is dark before content renders", [s.atContent, s.theme], ["dark", "dark"]);

  await page.goto(base + pathB);
  await new Promise((resolve) => setTimeout(resolve, 800));
  s = await page.evaluate(state);
  expect(`${pathB} opens dark before content renders`, [s.atContent, s.theme, s.bodyDark, s.pressed], ["dark", "dark", true, "true"]);

  await page.evaluate(`document.querySelector(".ojt-theme-toggle").click()`);
  await page.goto(base + pathB);
  s = await page.evaluate(state);
  expect("switching back to light persists", [s.atContent, s.theme, s.stored], ["light", "light", "light"]);
} finally {
  await page.close();
  stop();
}

for (const check of checks) {
  const detail = check.ok ? "" : `  (got ${JSON.stringify(check.actual)}, expected ${JSON.stringify(check.expected)})`;
  console.log(`${check.ok ? "PASS" : "FAIL"}  ${check.label}${detail}`);
}
if (checks.some((check) => !check.ok)) process.exitCode = 1;
