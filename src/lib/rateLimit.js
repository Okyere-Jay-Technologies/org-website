/**
 * In-process rate limiter for API routes.
 * Not suitable as the only defense at high scale, but it stops bots that hit
 * the same route many times from one IP before they can send many emails.
 *
 * window: sliding window in ms (default 60s)
 * max:    maximum requests per window (default 5)
 *
 * Usage:
 *   const limiter = rateLimit({ window: 60_000, max: 5 });
 *   ...
 *   if (!limiter.check(req)) return res.status(429).json({ error: "Too many requests." });
 */
export function rateLimit({ window: windowMs = 60_000, max = 5 } = {}) {
  /** { ip: [timestamps] } */
  const store = new Map();

  function ip(req) {
    return (
      (req.headers["x-forwarded-for"] ?? "").split(",")[0].trim() ||
      req.socket?.remoteAddress ||
      "unknown"
    );
  }

  return {
    check(req) {
      const key = ip(req);
      const now = Date.now();
      const times = (store.get(key) ?? []).filter((t) => now - t < windowMs);
      times.push(now);
      store.set(key, times);
      return times.length <= max;
    },
    /** Call periodically to prevent unbounded growth (optional). */
    prune() {
      const now = Date.now();
      for (const [key, times] of store.entries()) {
        const fresh = times.filter((t) => now - t < windowMs);
        if (fresh.length === 0) store.delete(key);
        else store.set(key, fresh);
      }
    },
  };
}
