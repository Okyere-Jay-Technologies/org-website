#!/usr/bin/env node
/**
 * Captures screenshots of pages in both themes at several widths. Run `pnpm build` first.
 * Output goes to .screenshots/ (git-ignored).
 *
 * Usage: node scripts/screenshot.mjs [--full] [--widths=1440,768,390] /path1 /path2
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { launchBrowser } from "./lib/browser.mjs";
import { startServer } from "./lib/server.mjs";

const args = process.argv.slice(2);
const full = args.includes("--full");
const widthArg = args.find((arg) => arg.startsWith("--widths="));
const widths = widthArg ? widthArg.split("=")[1].split(",").map(Number) : [1440, 768, 390];
const themeArg = args.find((arg) => arg.startsWith("--themes="));
const themes = themeArg ? themeArg.split("=")[1].split(",") : ["light", "dark"];
const paths = args.filter((arg) => arg.startsWith("/"));
if (paths.length === 0) paths.push("/");

const OUT = ".screenshots";
mkdirSync(OUT, { recursive: true });

const { base, stop } = await startServer();
const page = await launchBrowser();
const files = [];
try {
  for (const theme of themes) {
    await page.goto(`${base}/`);
    await page.evaluate(`localStorage.setItem("ojt-theme", "${theme}")`);
    for (const width of widths) {
      await page.viewport(width, width < 768 ? 844 : 900);
      for (const path of paths) {
        await page.goto(base + path);
        // Let fonts, images and entrance motion settle.
        await page.evaluate("document.fonts.ready.then(() => new Promise((r) => setTimeout(r, 900)))");
        if (full) {
          // Reveal everything that animates in on scroll before a full-page capture.
          await page.evaluate(
            "document.querySelectorAll('.ojt-reveal').forEach((el) => el.classList.add('is-visible'))",
          );
          await page.evaluate("new Promise((r) => setTimeout(r, 700))");
        }
        const name = `${path === "/" ? "home" : path.slice(1).replace(/\//g, "_")}-${theme}-${width}${full ? "-full" : ""}.png`;
        writeFileSync(join(OUT, name), await page.screenshot(full));
        files.push(name);
      }
    }
  }
} finally {
  if (page.consoleErrors.length) console.log("Console errors:\n  " + [...new Set(page.consoleErrors)].join("\n  "));
  await page.close();
  stop();
}
console.log(`Saved ${files.length} screenshots to ${OUT}/:\n  ${files.join("\n  ")}`);
