const { badRequest } = require('../../core/errors');

/** Fisher–Yates shuffle of a copy; `random` is injectable for tests. */
function shuffle(items, random = Math.random) {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

const sameSet = (a, b) => a.length === b.length && a.every((v) => b.includes(v));

/**
 * Which questions a new attempt shows, in what order, and in what option order.
 * mode 'wrong' keeps only questions whose latest answer was wrong (`lastResults`: id → is_correct).
 */
function planAttempt(questions, lastResults, { mode, shuffle_questions, shuffle_options }, random = Math.random) {
  const chosen = mode === 'wrong' ? questions.filter((q) => lastResults[q.id] === false) : questions;
  if (!chosen.length) throw badRequest(mode === 'wrong' ? 'No wrongly answered questions to review' : 'This quiz has no questions');

  const ids = chosen.map((q) => q.id);
  const questionIds = shuffle_questions ? shuffle(ids, random) : ids;
  const optionOrders = {};
  if (shuffle_options) {
    for (const q of chosen) optionOrders[q.id] = shuffle([...q.options.keys()], random);
  }
  return { mode, question_ids: questionIds, option_orders: optionOrders };
}

/** Check an answer against the question (indexes refer to the original option order). */
function grade(question, selected) {
  if (selected.some((i) => i >= question.options.length)) throw badRequest('Selected option is out of range');
  return sameSet(selected, question.correct_answers);
}

module.exports = { shuffle, sameSet, planAttempt, grade };
