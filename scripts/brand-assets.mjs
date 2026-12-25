#!/usr/bin/env node
/**
 * Generates the brand asset set in public/brand/ from the source logo (logo.png in the repo root).
 * The source file is only read, never modified. Re-run after replacing logo.png:
 *   node scripts/brand-assets.mjs
 *
 * The source is a flattened PNG on white. Each part (mark, wordmark) is rebuilt as a solid
 * color with an alpha channel derived from pixel darkness. This removes the white background
 * and compression artifacts and lets us recolor the logo for the dark theme.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";

const SOURCE = "logo.png";
const OUT = "public/brand";

// Regions measured from the source logo (1329x1106). See the band analysis in the commit notes.
const REGIONS = {
  mark: { left: 373, top: 114, width: 568, height: 566 },
  wordmark: { left: 70, top: 742, width: 1183, height: 245 },
};
const SPLIT_Y = 710; // Rows above belong to the mark, rows below to the wordmark.

// Brand colors. The mark color matches the --brand token; the wordmark matches the logo's slate.
export const PALETTE = {
  light: { mark: [2, 77, 98], wordmark: [61, 74, 82] }, // #024D62, #3D4A52
  dark: { mark: [63, 179, 200], wordmark: [233, 239, 241] }, // #3FB3C8, #E9EFF1
};

const luminance = (r, g, b) => 0.2126 * r + 0.7152 * g + 0.0722 * b;

/** Builds alpha masks for the mark and wordmark from the source pixels. */
async function readMasks() {
  const { data, info } = await sharp(SOURCE).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height, channels } = info;
  const alpha = new Uint8Array(width * height);
  // Fully transparent at or above this luminance; fully opaque at the ink luminance.
  const paper = 232;
  const ink = { mark: 70, wordmark: 82 };
  for (let y = 0; y < height; y += 1) {
    const inkLevel = y < SPLIT_Y ? ink.mark : ink.wordmark;
    for (let x = 0; x < width; x += 1) {
      const i = (y * width + x) * channels;
      const lum = luminance(data[i], data[i + 1], data[i + 2]);
      let a = (paper - lum) / (paper - inkLevel);
      a = Math.min(1, Math.max(0, a));
      if (a < 0.08) a = 0; // Drop faint artifacts.
      alpha[y * width + x] = Math.round(a * 255);
    }
  }
  return { alpha, width, height };
}

/** Returns an RGBA sharp image of one region, painted in `color`. */
function paint({ alpha, width }, region, color) {
  const { left, top, width: w, height: h } = region;
  const rgba = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const o = (y * w + x) * 4;
      rgba[o] = color[0];
      rgba[o + 1] = color[1];
      rgba[o + 2] = color[2];
      rgba[o + 3] = alpha[(top + y) * width + (left + x)];
    }
  }
  return sharp(rgba, { raw: { width: w, height: h, channels: 4 } });
}

const toBuffer = (image) => image.png({ compressionLevel: 9 }).toBuffer();

async function scaled(image, size) {
  return sharp(await toBuffer(image)).resize(size).png().toBuffer();
}

/** Full stacked logo (mark above wordmark), as in the source, on transparency. */
async function fullLogo(masks, colors) {
  const mark = await toBuffer(paint(masks, REGIONS.mark, colors.mark));
  const word = await toBuffer(paint(masks, REGIONS.wordmark, colors.wordmark));
  const pad = 40;
  const top = REGIONS.mark.top - pad;
  const bottom = REGIONS.wordmark.top + REGIONS.wordmark.height + pad;
  const left = REGIONS.wordmark.left - pad;
  const canvasWidth = REGIONS.wordmark.width + pad * 2;
  return sharp({
    create: { width: canvasWidth, height: bottom - top, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } },
  })
    .composite([
      { input: mark, left: REGIONS.mark.left - left, top: REGIONS.mark.top - top },
      { input: word, left: REGIONS.wordmark.left - left, top: REGIONS.wordmark.top - top },
    ])
    .png({ compressionLevel: 9 })
    .toBuffer()
    .then((buffer) => ({ buffer, width: canvasWidth, height: bottom - top }));
}

/** Horizontal lockup for the header: mark on the left, wordmark block on the right. */
async function lockup(masks, colors, markHeight = 160) {
  const markSize = { width: Math.round((REGIONS.mark.width / REGIONS.mark.height) * markHeight), height: markHeight };
  const wordHeight = Math.round(markHeight * 0.52);
  const wordWidth = Math.round((REGIONS.wordmark.width / REGIONS.wordmark.height) * wordHeight);
  const gap = Math.round(markHeight * 0.22);
  const mark = await scaled(paint(masks, REGIONS.mark, colors.mark), markSize);
  const word = await scaled(paint(masks, REGIONS.wordmark, colors.wordmark), { width: wordWidth, height: wordHeight });
  const width = markSize.width + gap + wordWidth;
  const buffer = await sharp({
    create: { width, height: markHeight, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } },
  })
    .composite([
      { input: mark, left: 0, top: 0 },
      { input: word, left: markSize.width + gap, top: Math.round((markHeight - wordHeight) / 2) },
    ])
    .png({ compressionLevel: 9 })
    .toBuffer();
  return { buffer, width, height: markHeight };
}

/** Mark centered on a square tile. `background` null keeps it transparent. */
async function markTile(masks, size, { background = null, padding = 0.14, radius = 0 } = {}) {
  const inner = Math.round(size * (1 - padding * 2));
  const mark = await scaled(paint(masks, REGIONS.mark, PALETTE.light.mark), { width: inner, height: inner, fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } });
  const layers = [];
  if (background) {
    const r = Math.round(size * radius);
    const tile = Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><rect width="${size}" height="${size}" rx="${r}" ry="${r}" fill="${background}"/></svg>`,
    );
    layers.push({ input: tile, left: 0, top: 0 });
  }
  const offset = Math.round((size - inner) / 2);
  layers.push({ input: mark, left: offset, top: offset });
  return sharp({ create: { width: size, height: size, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite(layers)
    .png({ compressionLevel: 9 })
    .toBuffer();
}

/** ICO container holding PNG images (supported by all current browsers). */
function ico(images) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);
  const entries = [];
  let offset = 6 + images.length * 16;
  for (const { size, buffer } of images) {
    const entry = Buffer.alloc(16);
    entry.writeUInt8(size >= 256 ? 0 : size, 0);
    entry.writeUInt8(size >= 256 ? 0 : size, 1);
    entry.writeUInt8(0, 2);
    entry.writeUInt8(0, 3);
    entry.writeUInt16LE(1, 4);
    entry.writeUInt16LE(32, 6);
    entry.writeUInt32LE(buffer.length, 8);
    entry.writeUInt32LE(offset, 12);
    offset += buffer.length;
    entries.push(entry);
  }
  return Buffer.concat([header, ...entries, ...images.map((image) => image.buffer)]);
}

async function main() {
  mkdirSync(OUT, { recursive: true });
  const masks = await readMasks();
  const written = [];
  const write = (name, buffer) => {
    writeFileSync(join(OUT, name), buffer);
    written.push(name);
  };

  for (const [theme, colors] of Object.entries(PALETTE)) {
    const suffix = theme === "dark" ? "-dark" : "";
    write(`logo-full${suffix}.png`, (await fullLogo(masks, colors)).buffer);
    write(`logo-lockup${suffix}.png`, (await lockup(masks, colors)).buffer);
    write(`logo-mark${suffix}.png`, await scaled(paint(masks, REGIONS.mark, colors.mark), { width: 512, height: 512, fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } }));
  }

  // Favicons sit on a white rounded tile so the mark stays visible on dark browser tabs.
  const favicon = (size) => markTile(masks, size, { background: "#ffffff", padding: 0.1, radius: 0.22 });
  const f16 = await favicon(16);
  const f32 = await favicon(32);
  const f48 = await favicon(48);
  write("favicon-32.png", f32);
  write("favicon.ico", ico([
    { size: 16, buffer: f16 },
    { size: 32, buffer: f32 },
    { size: 48, buffer: f48 },
  ]));
  // iOS fills transparency with black, so the touch icon uses a solid white square.
  write("apple-touch-icon.png", await markTile(masks, 180, { background: "#ffffff", padding: 0.16 }));
  write("icon-192.png", await markTile(masks, 192, { background: "#ffffff", padding: 0.16 }));
  write("icon-512.png", await markTile(masks, 512, { background: "#ffffff", padding: 0.16 }));

  // Open Graph image: the full logo centered on the light surface color.
  const full = await fullLogo(masks, PALETTE.light);
  const logoHeight = 380;
  const logoWidth = Math.round((full.width / full.height) * logoHeight);
  const logo = await sharp(full.buffer).resize({ width: logoWidth, height: logoHeight }).png().toBuffer();
  write(
    "og.png",
    await sharp({ create: { width: 1200, height: 630, channels: 4, background: "#f4f7f8" } })
      .composite([{ input: logo, left: Math.round((1200 - logoWidth) / 2), top: Math.round((630 - logoHeight) / 2) }])
      .png({ compressionLevel: 9 })
      .toBuffer(),
  );

  console.log(`Wrote ${written.length} files to ${OUT}: ${written.join(", ")}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
