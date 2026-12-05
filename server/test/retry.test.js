const { test } = require('node:test');
const assert = require('node:assert/strict');
const { withRetry } = require('../src/infrastructure/ai/retry');

const fail = (status) => Object.assign(new Error(`status ${status}`), { status });
const noWait = async () => {};

test('retries a transient error (503) and returns the later success', async () => {
  let calls = 0;
  const waits = [];
  const result = await withRetry(
    async () => {
      calls += 1;
      if (calls < 3) throw fail(503);
      return 'ok';
    },
    { delaysMs: [10, 20, 30], wait: async (ms) => waits.push(ms) },
  );
  assert.equal(result, 'ok');
  assert.equal(calls, 3);
  assert.deepEqual(waits, [10, 20]);
});

test('gives up after the last delay and throws the transient error', async () => {
  let calls = 0;
  await assert.rejects(
    withRetry(
      async () => {
        calls += 1;
        throw fail(429);
      },
      { delaysMs: [1, 1], wait: noWait },
    ),
    { status: 429 },
  );
  assert.equal(calls, 3);
});

test('does not retry permanent errors such as 400 (e.g. unsupported location)', async () => {
  let calls = 0;
  await assert.rejects(
    withRetry(
      async () => {
        calls += 1;
        throw fail(400);
      },
      { delaysMs: [1, 1], wait: noWait },
    ),
    { status: 400 },
  );
  assert.equal(calls, 1);
});
