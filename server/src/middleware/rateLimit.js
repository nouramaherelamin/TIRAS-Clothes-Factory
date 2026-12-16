import expressRateLimit from 'express-rate-limit';
import { isWorkersRuntime } from '../config/runtime.js';

/**
 * Workers-safe rate limiter:
 * - In Node.js: delegates to express-rate-limit.
 * - In Cloudflare Workers: uses a lazy-pruning Map sliding window (no global-scope setInterval).
 */
export function createRateLimiter({ windowMs = 15 * 60 * 1000, max = 100, message } = {}) {
  if (!isWorkersRuntime()) {
    return expressRateLimit({
      windowMs,
      max,
      standardHeaders: true,
      legacyHeaders: false,
      ...(message ? { message } : {}),
    });
  }

  const hits = new Map();

  return (req, res, next) => {
    const now = Date.now();
    const key =
      req.headers['cf-connecting-ip'] ||
      req.headers['x-forwarded-for'] ||
      req.ip ||
      'unknown';

    const entry = hits.get(key);
    if (!entry || now > entry.resetAt) {
      hits.set(key, { count: 1, resetAt: now + windowMs });
      // Lazy prune to keep memory bounded without setInterval
      if (hits.size > 1000) {
        for (const [k, v] of hits.entries()) {
          if (now > v.resetAt) hits.delete(k);
        }
      }
      return next();
    }

    entry.count += 1;
    if (entry.count > max) {
      return res.status(429).json(
        message || { error: 'Too many requests, please try again later.' }
      );
    }

    return next();
  };
}
