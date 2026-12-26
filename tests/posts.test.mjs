import { test } from "node:test";
import assert from "node:assert/strict";
import { POST_CATEGORIES, posts } from "../src/data/posts.js";
import { image } from "../src/data/images.js";
import { getPost, getPosts, readingMinutes } from "../src/lib/content/index.js";

const BLOCK_TYPES = new Set(["p", "h2", "list", "steps", "quote"]);

test("posts have unique slugs, a known category, an image and a valid body", () => {
  assert.equal(new Set(posts.map((post) => post.slug)).size, posts.length);
  for (const post of posts) {
    assert.ok(POST_CATEGORIES.includes(post.category), `${post.slug} category`);
    assert.ok(image(post.image).alt, `${post.slug} image alt`);
    assert.ok(post.title && post.summary, `${post.slug} title and summary`);
    assert.ok(post.body.length >= 4, `${post.slug} body`);
    for (const block of post.body) {
      assert.ok(BLOCK_TYPES.has(block.type), `${post.slug}: unknown block ${block.type}`);
      if (block.type === "list" || block.type === "steps") assert.ok(block.items.length > 0, `${post.slug} list items`);
      else assert.ok(block.text, `${post.slug} ${block.type} text`);
    }
  }
});

test("real posts have a date and author; samples have neither, and no statistics", () => {
  for (const post of posts) {
    if (post.sample) {
      assert.match(post.slug, /^sample-/);
      assert.equal(post.date, undefined, `${post.slug} must not have a date`);
      assert.equal(post.author, undefined, `${post.slug} must not have an author`);
      assert.doesNotMatch(JSON.stringify(post), /\d+\s?%|\d{2,}/, `${post.slug} has a figure`);
    } else {
      assert.match(post.date, /^\d{4}-\d{2}-\d{2}$/, `${post.slug} date`);
      assert.ok(post.author, `${post.slug} author`);
    }
  }
});

test("reading time is at least one minute and grows with length", () => {
  assert.equal(readingMinutes([]), 1);
  const long = [{ type: "p", text: "word ".repeat(1000) }];
  assert.equal(readingMinutes(long), 5);
});

test("getPosts returns summaries without bodies; getPost returns the full post", async () => {
  const list = await getPosts();
  assert.equal(list.length, posts.length);
  for (const post of list) {
    assert.equal(post.body, undefined);
    assert.ok(post.readingMinutes >= 1);
  }
  const full = await getPost(posts[0].slug);
  assert.equal(full.body.length, posts[0].body.length);
  assert.ok(full.otherPosts.every((other) => other.slug !== full.slug));
  assert.equal(await getPost("not-a-post"), null);
});
