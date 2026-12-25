import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// Reads the color tokens for each theme from _tokens.scss.
const source = readFileSync("src/styles/site/_tokens.scss", "utf8");
function tokens(selector) {
  const start = source.indexOf(`${selector} {`);
  const block = source.slice(start, source.indexOf("\n}", start));
  return Object.fromEntries([...block.matchAll(/--([a-z-]+):\s*(#[0-9a-f]{6});/gi)].map((m) => [m[1], m[2]]));
}

function luminance(hex) {
  const channel = (i) => {
    const value = parseInt(hex.slice(i, i + 2), 16) / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
}

function contrast(a, b) {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

// [foreground, background, minimum ratio]. 4.5 is WCAG AA for body text; 3 for large text and UI.
const PAIRS = [
  ["text", "bg", 4.5],
  ["text", "surface", 4.5],
  ["text-muted", "bg", 4.5],
  ["text-muted", "surface", 4.5],
  ["text-muted", "surface-raised", 4.5],
  ["brand", "bg", 4.5],
  ["brand", "surface", 4.5],
  ["brand", "brand-tint", 4.5],
  ["on-brand", "brand", 4.5],
  ["on-brand", "brand-hover", 4.5],
  ["focus-ring", "bg", 3],
];

for (const [theme, selector] of [["light", ":root"], ["dark", '[data-theme="dark"]']]) {
  const palette = tokens(selector);
  for (const [fg, bg, min] of PAIRS) {
    test(`${theme}: --${fg} on --${bg} meets ${min}:1`, () => {
      assert.ok(palette[fg] && palette[bg], `tokens --${fg} and --${bg} exist`);
      const ratio = contrast(palette[fg], palette[bg]);
      assert.ok(ratio >= min, `${palette[fg]} on ${palette[bg]} is ${ratio.toFixed(2)}:1`);
    });
  }
}

test("sample and placeholder badges are readable in both themes", () => {
  assert.ok(contrast("#9a3412", "#fff7ed") >= 4.5);
  assert.ok(contrast("#fcd34d", "#2b1a07") >= 4.5);
});

test("CTA panel text is readable on its dark background", () => {
  assert.ok(contrast("#c9d8dd", "#06232c") >= 4.5);
  assert.ok(contrast("#04161c", "#3fb3c8") >= 4.5);
});
