import { test } from "node:test";
import assert from "node:assert/strict";
import { GALLERY_CATEGORIES, gallery } from "../src/data/gallery.js";
import { getGallery } from "../src/lib/content/index.js";

test("gallery items have unique ids, a known category and a caption", () => {
  assert.equal(new Set(gallery.map((item) => item.id)).size, gallery.length);
  for (const item of gallery) {
    assert.ok(GALLERY_CATEGORIES.includes(item.category), `${item.id} category`);
    assert.ok(item.caption, `${item.id} caption`);
  }
});

test("every category has at least one item", () => {
  for (const category of GALLERY_CATEGORIES) {
    assert.ok(gallery.some((item) => item.category === category), category);
  }
});

test("placeholder items say so in their caption", () => {
  for (const item of gallery.filter((i) => i.placeholder)) assert.match(item.caption, /placeholder/i);
});

test("gallery images resolve with alt text", async () => {
  const { items, categories } = await getGallery();
  assert.deepEqual(categories, GALLERY_CATEGORIES);
  for (const item of items) assert.ok(item.image.src && item.image.alt, `${item.id} image alt`);
});
