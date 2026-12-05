const { log } = require('../../core/logger');

/** Gemini statuses that usually clear up on their own: rate limit, overload, server hiccup. */
const TRANSIENT_STATUSES = new Set([429, 500, 503, 504]);
const isTransient = (err) => TRANSIENT_STATUSES.has(err?.status);

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Call `fn`, retrying transient failures after each delay in `delaysMs` (default 2s, 5s, 10s).
 * Any other error, or the last transient one, is thrown as is.
 */
async function withRetry(fn, { delaysMs = [2000, 5000, 10000], label = 'call', wait = sleep } = {}) {
  for (let attempt = 0; ; attempt += 1) {
    try {
      return await fn();
    } catch (err) {
      if (!isTransient(err) || attempt >= delaysMs.length) throw err;
      log(`↻ ${label} failed with ${err.status}, retrying`, { attempt: attempt + 1, waitMs: delaysMs[attempt] });
      await wait(delaysMs[attempt]);
    }
  }
}

module.exports = { withRetry, isTransient };
