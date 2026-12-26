import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createSupabaseSource } from "../src/lib/content/supabase.js";
import { getCutoffIso, isAuthorizedCron, isValidRevalidatePath } from "../src/lib/infra.js";

test("supabase adapter falls back cleanly to fileSource when unconfigured or empty", async () => {
  const source = createSupabaseSource({ clientFactory: async () => null });
  const services = await source.services();
  assert.equal(services.length, 10);
  const projects = await source.projects();
  assert.ok(projects.length >= 8);
  const posts = await source.posts();
  assert.ok(posts.length >= 10);
});

test("supabase adapter maps rows returned from Supabase", async () => {
  const fakeClient = {
    from: (table) => ({
      select: () => ({
        order: async () => {
          if (table === "projects") {
            return {
              data: [
                {
                  slug: "real-project",
                  title: "Real Project",
                  service: "cloud-devops",
                  summary: "Built cleanly.",
                  scope: ["Design", "Build", "Deploy"],
                  sample: false,
                  image_url: "/images/projects/sample-cloud.webp",
                  image_alt: "Cloud",
                },
              ],
              error: null,
            };
          }
          return { data: [], error: null };
        },
      }),
    }),
  };
  const source = createSupabaseSource({ clientFactory: async () => fakeClient });
  const projects = await source.projects();
  assert.equal(projects.length, 1);
  assert.equal(projects[0].slug, "real-project");
  assert.equal(projects[0].sample, false);
  assert.ok(projects[0].image.src);
});

test("revalidate path guard allows only safe internal paths", () => {
  assert.equal(isValidRevalidatePath("/"), true);
  assert.equal(isValidRevalidatePath("/services/cloud-devops"), true);
  assert.equal(isValidRevalidatePath("//evil.com"), false);
  assert.equal(isValidRevalidatePath("https://evil.com"), false);
  assert.equal(isValidRevalidatePath("/../secret"), false);
  assert.equal(isValidRevalidatePath(""), false);
});

test("cron retention auth and cutoff helpers work as expected", () => {
  assert.equal(isAuthorizedCron("Bearer secret123", "secret123"), true);
  assert.equal(isAuthorizedCron("Bearer wrong", "secret123"), false);
  assert.equal(isAuthorizedCron("Bearer secret123", ""), false);
  const now = new Date("2026-12-26T00:00:00.000Z");
  assert.equal(getCutoffIso(10, now), "2026-12-16T00:00:00.000Z");
});

test("robots.txt blocks admin and api endpoints", () => {
  const robots = readFileSync("public/robots.txt", "utf8");
  assert.match(robots, /^Disallow:\s*\/admin$/m);
  assert.match(robots, /^Disallow:\s*\/api$/m);
  assert.match(robots, /^Sitemap:\s*https:\/\/okyerejayconsult\.tech\/sitemap\.xml$/m);
});

test("homepage places Clients and partners strip after Intro (Who we are)", () => {
  const home = readFileSync("src/pages/index.js", "utf8");
  const introIdx = home.indexOf("<Intro");
  const marqueeIdx = home.indexOf("<LogoMarquee");
  assert.ok(introIdx > 0 && marqueeIdx > introIdx, "LogoMarquee should follow Intro");
});
