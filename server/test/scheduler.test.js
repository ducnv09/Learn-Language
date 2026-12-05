// FSRS scheduling (pure, no database).
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { schedule, previewIntervals, State } = require('../src/modules/reviews/review.scheduler');
const { summarise, NEW_PER_DAY } = require('../src/modules/reviews/review.service');

const now = new Date('2026-12-05T02:00:00Z');
const minutes = (m) => m * 60;
const days = (d) => d * 86400;

test('a new card starts with short learning steps, Easy skips them', () => {
  const iv = previewIntervals(null, now);
  assert.equal(iv[1], minutes(1));
  assert.ok(iv[2] > iv[1] && iv[2] < iv[3], 'Hard sits between Again and Good');
  assert.equal(iv[3], minutes(10));
  assert.ok(iv[4] >= days(1), 'Easy graduates straight to a day interval');
});

test('rating a new card records the "before" state in the log', () => {
  const { card, log } = schedule(undefined, 3, now);
  assert.equal(card.state, State.Learning);
  assert.equal(card.reps, 1);
  assert.equal(log.state, State.New);
  assert.equal(log.rating, 3);
  assert.deepEqual(card.last_review, now);
});

test('Good twice graduates a card to a day interval', () => {
  const first = schedule(null, 3, now).card;
  const later = new Date(first.due.getTime());
  const second = schedule(first, 3, later).card;
  assert.equal(second.state, State.Review);
  assert.ok(second.scheduled_days >= 1);
  assert.ok(second.due - later >= 86400_000);
});

test('intervals grow with the rating and Again on a review card is a lapse', () => {
  // A card stored in the database (strings and numeric columns as pg returns them).
  const row = {
    due: '2026-12-05T02:00:00Z', stability: '5', difficulty: '5', scheduled_days: 5, learning_steps: 0,
    reps: 3, lapses: 0, state: State.Review, last_review: '2026-11-30T02:00:00Z',
  };
  const iv = previewIntervals(row, now);
  assert.ok(iv[1] < iv[2] && iv[2] < iv[3] && iv[3] < iv[4], JSON.stringify(iv));
  const { card } = schedule(row, 1, now);
  assert.equal(card.state, State.Relearning);
  assert.equal(card.lapses, 1);
});

test('only ratings 1–4 are accepted', () => {
  assert.throws(() => schedule(null, 0, now), RangeError);
  assert.throws(() => schedule(null, 5, now), RangeError);
});

test('due counts cap new cards at the daily allowance', () => {
  const decks = [
    { deck_id: 1, due: 3, new: 15 },
    { deck_id: 2, due: 0, new: 30 },
  ];
  const s = summarise(decks, { reviewed: 7, introduced: 5 });
  const left = NEW_PER_DAY - 5;
  assert.equal(s.due, 3);
  assert.equal(s.new, left);
  assert.equal(s.total, 3 + left);
  assert.equal(s.reviewed_today, 7);
  assert.deepEqual(s.decks[0], { deck_id: 1, due: 3, new: 15, total: 18 });
  assert.deepEqual(s.decks[1], { deck_id: 2, due: 0, new: left, total: left });
  assert.equal(summarise(decks, { reviewed: 40, introduced: 40 }).new, 0, 'never negative');
});
