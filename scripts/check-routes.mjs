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
 *   - a route rule (`require` / `forbid` patterns per route prefix) is violated.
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
        failures.push(
          `${path}: ${source} returned ${response.status}${location ? ` -> ${location}` : ""}`,
        );
        continue;
      }

      const type = response.headers.get("content-type") ?? "";
      if (!type.includes("text/html")) continue;
      const html = await response.text();

      const checkContent = config.checkContent ? config.checkContent(path) : true;
      if (checkContent) {
        for (const hit of findBanned(html)) {
          failures.push(`${path}: contains banned string ${hit}`);
        }
        if (config.forbidEmptyHash && /href=(["'])#?\1/.test(html)) {
          failures.push(`${path}: contains an empty or "#" link`);
        }
      }
      for (const rule of routeRules(path)) {
        for (const needed of rule.require ?? []) {
          if (!needed.test(html)) failures.push(`${path}: missing required ${needed}`);
        }
        for (const forbidden of rule.forbid ?? []) {
          if (forbidden.test(html)) failures.push(`${path}: contains forbidden ${forbidden}`);
        }
      }

      if (config.crawl && checkContent) {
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
  } finally {
    stop();
  }

  console.log(`Checked ${pages.size} pages and ${assets.size} assets against ${base}`);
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
