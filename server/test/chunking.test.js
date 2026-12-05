// Splitting long documents for the AI, running pieces with a concurrency cap, merging cards.
const { test } = require('node:test');
const assert = require('node:assert/strict');

process.env.DATABASE_URL ||= 'postgresql://unused@localhost:1/unused';
const { chunkText } = require('../src/infrastructure/documents');
const { settleWithLimit } = require('../src/core/concurrency');
const { dedupeByWord } = require('../src/modules/generation/generation.service')._internals;

test('a short document (e.g. a 100-word list) stays one piece', () => {
  const list = Array.from({ length: 100 }, (_, i) => `${i + 1}. word${i + 1} - nghĩa ${i + 1}`).join('\n');
  assert.deepEqual(chunkText(list, 12_000), [list]);
});

test('a long document is cut at line breaks into pieces no longer than the limit', () => {
  const lines = Array.from({ length: 2000 }, (_, i) => `Q${i}. Which statement about Oracle Net Services is true?`);
  const chunks = chunkText(lines.join('\n'), 12_000);
  assert.ok(chunks.length > 1);
  assert.ok(chunks.every((c) => c.length <= 12_000));
  // Nothing lost, no line split in two.
  assert.deepEqual(chunks.flatMap((c) => c.split('\n')), lines);
});

test('a single line longer than the limit is cut by length', () => {
  const chunks = chunkText('x'.repeat(25), 10);
  assert.deepEqual(chunks, ['x'.repeat(10), 'x'.repeat(10), 'x'.repeat(5)]);
});

test('settleWithLimit keeps order, never exceeds the limit and reports failures per item', async () => {
  let running = 0;
  let peak = 0;
  const results = await settleWithLimit([1, 2, 3, 4, 5, 6, 7], 3, async (n) => {
    running += 1;
    peak = Math.max(peak, running);
    await new Promise((r) => setTimeout(r, 5));
    running -= 1;
    if (n === 4) throw new Error('piece 4 failed');
    return n * 10;
  });
  assert.equal(peak, 3);
  assert.deepEqual(
    results.map((r) => (r.status === 'fulfilled' ? r.value : r.reason.message)),
    [10, 20, 30, 'piece 4 failed', 50, 60, 70],
  );
});

test('cards from different pieces are merged without duplicate words', () => {
  const cards = [{ word: 'listener' }, { word: 'utility' }, { word: 'Listener ' }, { word: 'migrate' }, { word: 'UTILITY' }];
  assert.deepEqual(
    dedupeByWord(cards).map((c) => c.word),
    ['listener', 'utility', 'migrate'],
  );
});
