/**
 * Builds the social-profile icons used in emails (public/brand/social/<key>.png).
 * Mail apps such as Gmail and Outlook do not show SVG, so emails need small PNGs.
 * Source glyphs: src/components/ui/BrandIcon.jsx (Simple Icons, CC0). Run: node scripts/build-email-icons.mjs
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import sharp from "sharp";

const OUT = "public/brand/social";
const SIZE = 96; // drawn at 3x, shown at 32 px
const BG = "#024d62";

const source = readFileSync("src/components/ui/BrandIcon.jsx", "utf8");
const glyphs = Object.fromEntries([...source.matchAll(/^\s+(\w+): \{ label: "[^"]+", d: "([^"]+)"/gm)].map((m) => [m[1], `<path fill="#fff" d="${m[2]}"/>`]));
glyphs.website = `<g fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3Z"/></g>`;

mkdirSync(OUT, { recursive: true });
for (const [key, glyph] of Object.entries(glyphs)) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" viewBox="0 0 ${SIZE} ${SIZE}"><circle cx="48" cy="48" r="48" fill="${BG}"/><g transform="translate(26 26) scale(1.8333)">${glyph}</g></svg>`;
  writeFileSync(`${OUT}/${key}.png`, await sharp(Buffer.from(svg)).png({ compressionLevel: 9, palette: true }).toBuffer());
  console.log(`${OUT}/${key}.png`);
}
