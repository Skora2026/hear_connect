const buckets = new Map();
const MAX_BUCKETS = 2000;

function sweep(now) {
  for (const [key, entry] of buckets) {
    if (entry.resetAt <= now) buckets.delete(key);
  }
}

/**
 * Simple per-IP limiter, kept in memory (single server process).
 * windowMs: length of the window, max: allowed hits per window.
 */
export default function rateLimit({ windowMs = 15 * 60 * 1000, max = 10, message } = {}) {
  return (req, res, next) => {
    const now = Date.now();
    const key = `${req.ip}|${req.baseUrl}${req.path}`;
    let entry = buckets.get(key);

    if (!entry || entry.resetAt <= now) {
      if (entry) buckets.delete(key);
      if (buckets.size >= MAX_BUCKETS) sweep(now);
      if (buckets.size >= MAX_BUCKETS) {
        buckets.delete(buckets.keys().next().value);
      }
      entry = { count: 0, resetAt: now + windowMs };
      buckets.set(key, entry);
    }

    entry.count += 1;

    if (entry.count > max) {
      res.set("Retry-After", String(Math.ceil((entry.resetAt - now) / 1000)));
      return res.status(429).json({
        error: message || "Too many attempts. Please try again in a few minutes.",
      });
    }

    next();
  };
}
