/**
 * Like Promise.allSettled(items.map(fn)), but with at most `limit` calls running at once
 * (keeps bursts of AI calls under the provider's per-minute rate limit).
 * Results keep the order of `items`.
 */
async function settleWithLimit(items, limit, fn) {
  const results = new Array(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const i = next++;
      try {
        results[i] = { status: 'fulfilled', value: await fn(items[i], i) };
      } catch (reason) {
        results[i] = { status: 'rejected', reason };
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
}

module.exports = { settleWithLimit };
