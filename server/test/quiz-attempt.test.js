// Quiz attempt planning and grading (pure, no database).
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { shuffle, planAttempt, grade } = require('../src/modules/quiz-attempts/attempt.plan');

const questions = [
  { id: 10, options: ['a', 'b', 'c'], correct_answers: [0] },
  { id: 11, options: ['a', 'b'], correct_answers: [1] },
  { id: 12, options: ['a', 'b', 'c', 'd'], correct_answers: [0, 2] },
];
const plain = { mode: 'all', shuffle_questions: false, shuffle_options: false };

/** Deterministic pseudo-random numbers for repeatable shuffles. */
function seeded(seed) {
  return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
}

test('shuffle keeps every item and does not touch the input', () => {
  const input = [1, 2, 3, 4, 5, 6];
  const out = shuffle(input, seeded(42));
  assert.deepEqual(input, [1, 2, 3, 4, 5, 6]);
  assert.deepEqual([...out].sort(), input);
  assert.notDeepEqual(out, input);
});

test('a plain attempt keeps the original order', () => {
  assert.deepEqual(planAttempt(questions, {}, plain), { mode: 'all', question_ids: [10, 11, 12], option_orders: {} });
});

test('wrong-only keeps questions whose latest answer was wrong', () => {
  const plan = planAttempt(questions, { 10: false, 11: true, 12: false }, { ...plain, mode: 'wrong' });
  assert.deepEqual(plan.question_ids, [10, 12]);
});

test('wrong-only with nothing wrong is a 400', () => {
  assert.throws(() => planAttempt(questions, { 10: true }, { ...plain, mode: 'wrong' }), (err) => err.status === 400);
});

test('shuffling options stores a permutation per question', () => {
  const plan = planAttempt(questions, {}, { ...plain, shuffle_questions: true, shuffle_options: true }, seeded(7));
  assert.deepEqual([...plan.question_ids].sort(), [10, 11, 12]);
  for (const q of questions) assert.deepEqual([...plan.option_orders[q.id]].sort(), [...q.options.keys()]);
});

test('grading uses original option indexes, order-insensitive', () => {
  assert.equal(grade(questions[2], [2, 0]), true);
  assert.equal(grade(questions[2], [0]), false);
  assert.equal(grade(questions[0], [1]), false);
  assert.throws(() => grade(questions[1], [5]), (err) => err.status === 400);
});
