const { transaction } = require('../../core/db');
const { orNotFound } = require('../../core/errors');
const { log } = require('../../core/logger');
const { timeZone } = require('../../config/env');
const reviewRepository = require('./review.repository');
const { schedule, previewIntervals } = require('./review.scheduler');

/** At most this many never-seen cards are introduced per day (across all decks), like Anki's default. */
const NEW_PER_DAY = 20;

const FLASHCARD_FIELDS = ['id', 'deck_id', 'word', 'definition', 'translation', 'pronunciation', 'example_sentence', 'created_at'];
const pick = (row, keys) => Object.fromEntries(keys.map((k) => [k, row[k]]));

/** Flashcard + its schedule (null when new) + seconds until it would be due after each rating. */
function queueItem(row, isNew, now) {
  return {
    ...pick(row, FLASHCARD_FIELDS),
    review: isNew ? null : { due: row.due, state: row.state, reps: row.reps, lapses: row.lapses, scheduled_days: row.scheduled_days },
    intervals: previewIntervals(isNew ? null : row, now),
  };
}

/** Split today's new-card allowance between decks: each deck can show at most what is left overall. */
function summarise(deckRows, today) {
  const newLeft = Math.max(0, NEW_PER_DAY - today.introduced);
  const decks = deckRows.map((d) => {
    const fresh = Math.min(d.new, newLeft);
    return { deck_id: d.deck_id, due: d.due, new: fresh, total: d.due + fresh };
  });
  const due = deckRows.reduce((sum, d) => sum + d.due, 0);
  const fresh = Math.min(
    deckRows.reduce((sum, d) => sum + d.new, 0),
    newLeft,
  );
  return { due, new: fresh, total: due + fresh, reviewed_today: today.reviewed, new_per_day: NEW_PER_DAY, decks };
}

const reviewService = {
  async counts() {
    const [deckRows, today] = await Promise.all([reviewRepository.countByDeck(timeZone), reviewRepository.todayStats(timeZone)]);
    return summarise(deckRows, today);
  },

  /** Cards to study now: everything due today, then new cards up to today's allowance. */
  async queue({ deck_id: deckId, limit }) {
    const now = new Date();
    const [due, today] = await Promise.all([reviewRepository.findDue(timeZone, { deckId, limit }), reviewRepository.todayStats(timeZone)]);
    const newLimit = Math.min(Math.max(0, NEW_PER_DAY - today.introduced), limit - due.length);
    const fresh = await reviewRepository.findNew({ deckId, limit: newLimit });
    return [...due.map((r) => queueItem(r, false, now)), ...fresh.map((r) => queueItem(r, true, now))];
  },

  /** Record a rating and return when the card comes back. */
  rate: (flashcardId, rating) =>
    transaction(async (db) => {
      orNotFound(await reviewRepository.flashcardExists(flashcardId, db), 'Flashcard');
      const now = new Date();
      const before = await reviewRepository.findStateForUpdate(flashcardId, db);
      const { card, log: entry } = schedule(before, rating, now);
      const saved = await reviewRepository.saveState(timeZone, flashcardId, card, db);
      await reviewRepository.insertLog(flashcardId, entry, db);
      log('review rated', { flashcard: flashcardId, rating, state: saved.state, due: saved.due.toISOString() });
      return {
        flashcard_id: flashcardId,
        rating,
        review: { due: saved.due, state: saved.state, reps: saved.reps, lapses: saved.lapses, scheduled_days: saved.scheduled_days },
        due_today: saved.due_today,
        intervals: previewIntervals(saved, now),
      };
    }),
};

module.exports = { reviewService, summarise, NEW_PER_DAY };
