/**
 * Rate limiting for API routes.
 *
 * The counter lives in Postgres (public.rate_limit_hit, migration 20261228_security_hardening.sql),
 * so every Vercel instance shares it and a cold start does not reset it. If the database cannot
 * answer (not configured, migration not applied, timeout), the limiter falls back to a counter in
 * this instance's memory instead of failing open entirely.
 *
 * Keys are hashed with SHA-256 before they are stored: no raw IP address or email reaches the table.
 *
 * Usage:
 *   const limiter = rateLimit({ name: "contact", window: 60_000, max: 5 });
 *   if (!(await limiter.consume(req, res))) return res.status(429).json({ error: "Too many requests." });
 *
 * Pure apart from the default store (loaded lazily), so tests pass `store` and import this directly.
 */
import { clientIp } from "./clientIp.js";

const MEMORY_MAX_KEYS = 5000;

/** SHA-256 hex via Web Crypto (Node 18+ and the edge runtime; no node: import). */
export async function sha256Hex(text) {
  const bytes = new TextEncoder().encode(String(text));
  const digest = await globalThis.crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

/** Fixed-window counter in memory. Bounded so a flood of distinct keys cannot exhaust memory. */
export function createMemoryStore() {
  const store = new Map();
  return {
    async hit(key, windowMs, max) {
      const now = Date.now();
      let entry = store.get(key);
      if (!entry || now - entry.start >= windowMs) entry = { start: now, hits: 0 };
      entry.hits += 1;
      store.set(key, entry);
      if (store.size > MEMORY_MAX_KEYS) {
        for (const [k, v] of store) {
          if (now - v.start >= windowMs) store.delete(k);
          if (store.size <= MEMORY_MAX_KEYS / 2) break;
        }
        // Still full of live keys: drop the oldest entries (Map keeps insertion order).
        for (const k of store.keys()) {
          if (store.size <= MEMORY_MAX_KEYS) break;
          store.delete(k);
        }
      }
      const retryAfter = Math.max(1, Math.ceil((entry.start + windowMs - now) / 1000));
      return { allowed: entry.hits <= max, hits: entry.hits, retryAfter };
    },
  };
}

/** Store backed by the rate_limit_hit() database function. Returns null when Supabase is not configured. */
async function createDatabaseStore() {
  const { getSupabaseAdminClient } = await import("./supabase/server.js");
  const db = getSupabaseAdminClient();
  if (!db) return null;
  return {
    async hit(key, windowMs, max) {
      const { data, error } = await db.rpc("rate_limit_hit", {
        p_key: key,
        p_window_seconds: Math.max(1, Math.round(windowMs / 1000)),
        p_max: max,
      });
      if (error || !data || typeof data.allowed !== "boolean") throw new Error(error?.message ?? "bad rate limit reply");
      return { allowed: data.allowed, hits: data.hits, retryAfter: data.retry_after };
    },
  };
}

let warned = false;

/**
 * @param {object} opts
 * @param {string} opts.name     bucket name, part of the stored key (e.g. "contact")
 * @param {number} opts.window   window length in ms (default 60s)
 * @param {number} opts.max      requests allowed per window (default 5)
 * @param {object} [opts.store]  { hit(key, windowMs, max) }; defaults to the database store
 */
export function rateLimit({ name = "api", window: windowMs = 60_000, max = 5, store } = {}) {
  const memory = createMemoryStore();
  let primary = store ?? null;
  let primaryLoaded = Boolean(store);

  async function hit(key) {
    if (!primaryLoaded) {
      primaryLoaded = true;
      primary = await createDatabaseStore().catch(() => null);
    }
    if (primary) {
      try {
        return await primary.hit(key, windowMs, max);
      } catch (err) {
        if (!warned) {
          warned = true;
          console.warn("[rateLimit] database store unavailable, using memory:", err?.message ?? err);
        }
      }
    }
    return memory.hit(key, windowMs, max);
  }

  return {
    /**
     * Counts one request. Returns true when it is allowed. Sets RateLimit-* headers on `res`,
     * and Retry-After when it is refused. `identifier` defaults to the client IP.
     */
    async consume(req, res, identifier) {
      const id = identifier ?? clientIp(req) ?? "unknown";
      const key = `${name}:${await sha256Hex(`${name}|${id || "unknown"}`)}`;
      const result = await hit(key);
      if (res?.setHeader) {
        res.setHeader("RateLimit-Limit", String(max));
        res.setHeader("RateLimit-Remaining", String(Math.max(0, max - result.hits)));
        if (!result.allowed) res.setHeader("Retry-After", String(result.retryAfter));
      }
      return result.allowed;
    },
  };
}
