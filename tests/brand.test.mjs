import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import sharp from "sharp";

// Expected output of scripts/brand-assets.mjs. Regenerate with `node scripts/brand-assets.mjs`.
const EXPECTED = {
  "logo-lockup.png": [597, 160],
  "logo-lockup-dark.png": [597, 160],
  "logo-full.png": [1263, 953],
  "logo-full-dark.png": [1263, 953],
  "logo-mark.png": [512, 512],
  "logo-mark-dark.png": [512, 512],
  "favicon-32.png": [32, 32],
  "apple-touch-icon.png": [180, 180],
  "icon-192.png": [192, 192],
  "icon-512.png": [512, 512],
  "og.png": [1200, 630],
};

for (const [file, [width, height]] of Object.entries(EXPECTED)) {
  test(`brand asset ${file} is ${width}x${height}`, async () => {
    const path = `public/brand/${file}`;
    assert.ok(existsSync(path), `${path} exists`);
    const meta = await sharp(path).metadata();
    assert.deepEqual([meta.width, meta.height], [width, height]);
  });
}

test("logo files have a transparent background", async () => {
  for (const file of ["logo-lockup.png", "logo-full.png", "logo-mark.png"]) {
    const { data, info } = await sharp(`public/brand/${file}`).raw().toBuffer({ resolveWithObject: true });
    assert.equal(info.channels, 4, `${file} has alpha`);
    assert.equal(data[3], 0, `${file} top-left pixel is transparent`);
  }
});

test("favicon.ico is an icon container with 3 sizes", () => {
  const buffer = readFileSync("public/brand/favicon.ico");
  assert.equal(buffer.readUInt16LE(2), 1, "type is icon");
  assert.equal(buffer.readUInt16LE(4), 3, "three images");
});

test("web manifest points at existing icons", () => {
  const manifest = JSON.parse(readFileSync("public/site.webmanifest", "utf8"));
  assert.equal(manifest.name, "OKYERE JAY TECHNOLOGIES");
  for (const icon of manifest.icons) assert.ok(existsSync(`public${icon.src}`), icon.src);
});
