const { fsrs, createEmptyCard, Rating, State } = require('ts-fsrs');

/**
 * FSRS (Free Spaced Repetition Scheduler) via ts-fsrs, kept free of SQL so it can be unit-tested.
 *
 * Each card has a memory state: `stability` (days until recall chance drops to 90%) and
 * `difficulty` (1–10). A rating updates both and sets the next `due` date. New cards and lapsed
 * cards first go through short learning steps (1 min, 10 min) before they get day intervals.
 */
const scheduler = fsrs(); // defaults: 90% desired retention, learning steps 1m/10m, max interval 100 years

const RATINGS = [Rating.Again, Rating.Hard, Rating.Good, Rating.Easy];

const toDate = (value) => (value instanceof Date ? value : new Date(value));

/** A `card_reviews` row (or undefined for a card never reviewed) → ts-fsrs Card. */
function toCard(row, now) {
  if (!row) return createEmptyCard(now);
  return {
    due: toDate(row.due),
    stability: Number(row.stability),
    difficulty: Number(row.difficulty),
    scheduled_days: row.scheduled_days,
    learning_steps: row.learning_steps,
    reps: row.reps,
    lapses: row.lapses,
    state: row.state,
    last_review: row.last_review ? toDate(row.last_review) : undefined,
  };
}

/** Columns written to `card_reviews` from a scheduled ts-fsrs Card. */
const toRow = (card) => ({
  due: card.due,
  stability: card.stability,
  difficulty: card.difficulty,
  scheduled_days: card.scheduled_days,
  learning_steps: card.learning_steps,
  reps: card.reps,
  lapses: card.lapses,
  state: card.state,
  last_review: card.last_review ?? null,
});

/** Apply one rating (1 again … 4 easy). Returns the new state and the log of the state before it. */
function schedule(row, rating, now = new Date()) {
  if (!RATINGS.includes(rating)) throw new RangeError(`Invalid rating: ${rating}`);
  const { card, log } = scheduler.next(toCard(row, now), now, rating);
  return {
    card: toRow(card),
    log: {
      rating,
      state: log.state,
      due: log.due,
      stability: log.stability,
      difficulty: log.difficulty,
      scheduled_days: log.scheduled_days,
      learning_steps: log.learning_steps,
      reviewed_at: now,
    },
  };
}

/** Seconds from `now` until the card would be due again for each rating: { 1: 60, 2: 330, 3: 600, 4: 691200 }. */
function previewIntervals(row, now = new Date()) {
  const preview = scheduler.repeat(toCard(row, now), now);
  return Object.fromEntries(RATINGS.map((r) => [r, Math.max(0, Math.round((preview[r].card.due - now) / 1000))]));
}

module.exports = { schedule, previewIntervals, toCard, RATINGS, Rating, State };
