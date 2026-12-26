#!/usr/bin/env node
/**
 * Route checker.
 *
 * Starts `next start` on a free port (or uses BASE_URL when set), requests every
 * route in routes.config.mjs, follows internal links and images found in the HTML,
 * and fails when:
 *   - a configured route does not return 200,
 *   - an internal link or image does not return 200 (redirects count as failures,
 *     because the site should link to final URLs),
 *   - the HTML contains a banned string (template leftovers or unverified claims),
 *   - `href="#"` appears while `forbidEmptyHash` is enabled,
 *   - a route rule (`require` / `forbid` patterns per route prefix) is violated,
 *   - a listed old URL does not redirect to its target,
 *   - a listed unknown URL does not return the custom 404 page.
 *
 * Run `pnpm build` first, then `pnpm check:routes`.
 */
import config from "./routes.config.mjs";
import { startServer } from "./lib/server.mjs";

const decode = (value) => value.replace(/&amp;/g, "&");

/** Internal URLs only: absolute paths, not protocol-relative, without the hash. */
function internalPath(raw) {
  const value = decode(raw.trim());
  if (!value.startsWith("/") || value.startsWith("//")) return null;
  const withoutHash = value.split("#")[0];
  return withoutHash || null;
}

function extract(html, pattern) {
  return [...html.matchAll(pattern)].map((match) => match[1]);
}

function findBanned(html) {
  const hits = [];
  for (const rule of config.banned ?? []) {
    if (rule instanceof RegExp) {
      if (rule.test(html)) hits.push(String(rule));
    } else if (html.toLowerCase().includes(String(rule).toLowerCase())) {
      hits.push(JSON.stringify(rule));
    }
  }
  return hits;
}

function routeRules(path) {
  return (config.rules ?? []).filter((rule) =>
    rule.match instanceof RegExp ? rule.match.test(path) : path === rule.match,
  );
}

async function main() {
  const { base, stop } = await startServer();
  const failures = [];
  const pages = new Map();
  const assets = new Map();
  const queue = [...config.routes];
  const configured = new Set(config.routes);

  try {
    while (queue.length > 0) {
      const path = queue.shift();
      if (pages.has(path)) continue;

      const response = await fetch(base + path, { redirect: "manual" });
      pages.set(path, response.status);
      if (response.status !== 200) {
        const source = configured.has(path) ? "configured route" : "linked page";
        const location = response.headers.get("location");
        // Pages listed in skipLinked are intentionally not live yet.
        if (!configured.has(path) && (config.skipLinked ?? []).includes(path)) continue;
        failures.push(
          `${path}: ${source} returned ${response.status}${location ? ` -> ${location}` : ""}`,
        );
        continue;
      }

      const type = response.headers.get("content-type") ?? "";
      if (!type.includes("text/html")) continue;
      const html = await response.text();

      for (const hit of findBanned(html)) {
        failures.push(`${path}: contains banned string ${hit}`);
      }
      if (config.forbidEmptyHash && /href=(["'])#?\1/.test(html)) {
        failures.push(`${path}: contains an empty or "#" link`);
      }
      for (const rule of routeRules(path)) {
        for (const needed of rule.require ?? []) {
          if (!needed.test(html)) failures.push(`${path}: missing required ${needed}`);
        }
        for (const forbidden of rule.forbid ?? []) {
          if (forbidden.test(html)) failures.push(`${path}: contains forbidden ${forbidden}`);
        }
      }

      if (config.crawl) {
        for (const href of extract(html, /<a\b[^>]*\bhref="([^"]*)"/g)) {
          const linked = internalPath(href);
          if (linked && !pages.has(linked)) queue.push(linked);
        }
      }

      const assetUrls = [
        ...extract(html, /<img\b[^>]*\bsrc="([^"]*)"/g),
        ...extract(html, /<link\b[^>]*\brel="(?:icon|apple-touch-icon|manifest)"[^>]*\bhref="([^"]*)"/g),
      ];
      for (const src of assetUrls) {
        const asset = internalPath(src);
        if (!asset || assets.has(asset)) continue;
        const assetResponse = await fetch(base + asset, { redirect: "manual" });
        assets.set(asset, assetResponse.status);
        if (assetResponse.status !== 200) {
          failures.push(`${path}: asset ${asset} returned ${assetResponse.status}`);
        }
      }
    }

    // Old URLs must redirect to the expected target with the expected status.
    for (const { from, to, status } of config.redirects ?? []) {
      const response = await fetch(base + from, { redirect: "manual" });
      const location = response.headers.get("location");
      const target = location ? new URL(location, base) : null;
      const actual = target ? `${target.pathname}${target.hash}` : null;
      const statusOk = status ? response.status === status : [307, 308].includes(response.status);
      if (!statusOk || actual !== to) {
        failures.push(`${from}: expected redirect to ${to}${status ? ` (${status})` : ""}, got ${response.status} -> ${actual}`);
      }
    }

    // Unknown URLs must return the custom 404 page.
    for (const path of config.notFound ?? []) {
      const response = await fetch(base + path, { redirect: "manual" });
      const html = await response.text();
      if (response.status !== 404) failures.push(`${path}: expected 404, got ${response.status}`);
      else if (!html.includes("This page could not be found")) failures.push(`${path}: custom 404 page is missing`);
    }
    for (const { path, status, contains } of config.statusPages ?? []) {
      const response = await fetch(base + path, { redirect: "manual" });
      const html = await response.text();
      if (response.status !== status) failures.push(`${path}: expected ${status}, got ${response.status}`);
      else if (contains && !html.includes(contains)) failures.push(`${path}: missing text "${contains}"`);
    }
  } finally {
    stop();
  }

  console.log(`Checked ${pages.size} pages and ${assets.size} assets against ${base}`);
  console.log(`Checked ${(config.redirects ?? []).length} redirects and ${(config.notFound ?? []).length} missing pages`);
  if (failures.length > 0) {
    console.error(`\n${failures.length} problem(s):`);
    for (const failure of failures) console.error(`  - ${failure}`);
    process.exitCode = 1;
  } else {
    console.log("All routes passed.");
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
