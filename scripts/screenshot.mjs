#!/usr/bin/env node
/**
 * Captures screenshots of pages in both themes at several widths. Run `pnpm build` first.
 * Output goes to .screenshots/ (git-ignored).
 *
 * Usage: node scripts/screenshot.mjs [--full] [--widths=1440,768,390] /path1 /path2
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { launchBrowser } from "./lib/browser.mjs";
import { startServer } from "./lib/server.mjs";

const args = process.argv.slice(2);
const full = args.includes("--full");
const tiles = args.includes("--tiles");
const widthArg = args.find((arg) => arg.startsWith("--widths="));
const widths = widthArg ? widthArg.split("=")[1].split(",").map(Number) : [1440, 768, 390];
const themeArg = args.find((arg) => arg.startsWith("--themes="));
const themes = themeArg ? themeArg.split("=")[1].split(",") : ["light", "dark"];
const paths = args.filter((arg) => arg.startsWith("/"));
if (paths.length === 0) paths.push("/");

const OUT = process.env.SCREENSHOT_DIR ?? ".screenshots";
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
          // Load lazy images now, scroll through the page, then return to the top.
          await page.evaluate(`(async () => {
            document.querySelectorAll('img[loading="lazy"]').forEach((img) => { img.loading = "eager"; });
            for (let y = 0; y < document.body.scrollHeight; y += window.innerHeight / 2) {
              window.scrollTo(0, y);
              await new Promise((r) => setTimeout(r, 120));
            }
            window.scrollTo(0, 0);
            const loaded = Promise.all([...document.images].map((img) => img.decode().catch(() => null)));
            await Promise.race([loaded, new Promise((r) => setTimeout(r, 8000))]);
          })()`);
          // Reveal everything that animates in on scroll before a full-page capture.
          await page.evaluate(
            "document.querySelectorAll('.ojt-reveal').forEach((el) => el.classList.add('is-visible'))",
          );
          await page.evaluate("new Promise((r) => setTimeout(r, 700))");
        }
        const name = `${path === "/" ? "home" : path.slice(1).replace(/\//g, "_")}-${theme}-${width}${full ? "-full" : ""}.png`;
        const shot = await page.screenshot(full);
        writeFileSync(join(OUT, name), shot);
        files.push(name);
        if (full && tiles) {
          // Split long captures into viewport-sized tiles that are easier to review.
          const { height } = await sharp(shot).metadata();
          const tileHeight = width < 768 ? 1400 : 1600;
          for (let top = 0, index = 1; top < height; top += tileHeight, index += 1) {
            const tile = name.replace(".png", `-part${index}.png`);
            await sharp(shot)
              .extract({ left: 0, top, width, height: Math.min(tileHeight, height - top) })
              .toFile(join(OUT, tile));
            files.push(tile);
          }
        }
      }
    }
  }
} finally {
  if (page.consoleErrors.length) console.log("Console errors:\n  " + [...new Set(page.consoleErrors)].join("\n  "));
  await page.close();
  stop();
}
console.log(`Saved ${files.length} screenshots to ${OUT}/:\n  ${files.join("\n  ")}`);
