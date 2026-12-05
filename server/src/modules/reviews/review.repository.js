const { pool } = require('../../core/db');

// "Today" in the study time zone ($1 in every query below), as timestamptz bounds.
const DAY_START = `(date_trunc('day', now() AT TIME ZONE $1) AT TIME ZONE $1)`;
const DAY_END = `((date_trunc('day', now() AT TIME ZONE $1) + interval '1 day') AT TIME ZONE $1)`;

const STATE_COLUMNS = `cr.due, cr.stability, cr.difficulty, cr.scheduled_days, cr.learning_steps,
  cr.reps, cr.lapses, cr.state, cr.last_review`;

const reviewRepository = {
  /** Cards already in the schedule that are due before the end of today, earliest first. */
  async findDue(tz, { deckId, limit }) {
    const { rows } = await pool.query(
      `SELECT f.*, ${STATE_COLUMNS}
       FROM flashcards f JOIN card_reviews cr ON cr.flashcard_id = f.id
       WHERE cr.due < ${DAY_END} AND ($2::int IS NULL OR f.deck_id = $2)
       ORDER BY cr.due, f.id LIMIT $3`,
      [tz, deckId ?? null, limit],
    );
    return rows;
  },

  /** Cards never reviewed, in the order they were added. */
  async findNew({ deckId, limit }) {
    if (limit <= 0) return [];
    const { rows } = await pool.query(
      `SELECT f.* FROM flashcards f LEFT JOIN card_reviews cr ON cr.flashcard_id = f.id
       WHERE cr.flashcard_id IS NULL AND ($1::int IS NULL OR f.deck_id = $1)
       ORDER BY f.created_at, f.id LIMIT $2`,
      [deckId ?? null, limit],
    );
    return rows;
  },

  /** Per deck: cards due today and cards never reviewed. Decks without cards are left out. */
  async countByDeck(tz) {
    const { rows } = await pool.query(
      `SELECT f.deck_id,
         COUNT(*) FILTER (WHERE cr.flashcard_id IS NOT NULL AND cr.due < ${DAY_END})::int AS due,
         COUNT(*) FILTER (WHERE cr.flashcard_id IS NULL)::int AS new
       FROM flashcards f LEFT JOIN card_reviews cr ON cr.flashcard_id = f.id
       GROUP BY f.deck_id`,
      [tz],
    );
    return rows;
  },

  /** Ratings given today, and how many of them were a card's first review. */
  async todayStats(tz) {
    const { rows } = await pool.query(
      `SELECT COUNT(*)::int AS reviewed, COUNT(*) FILTER (WHERE state = 0)::int AS introduced
       FROM review_logs WHERE reviewed_at >= ${DAY_START}`,
      [tz],
    );
    return rows[0];
  },

  async flashcardExists(id, db = pool) {
    const { rows } = await db.query('SELECT 1 FROM flashcards WHERE id = $1', [id]);
    return rows.length > 0;
  },

  /** Current state, locked until the transaction ends so two quick ratings cannot interleave. */
  async findStateForUpdate(flashcardId, db) {
    const { rows } = await db.query('SELECT * FROM card_reviews WHERE flashcard_id = $1 FOR UPDATE', [flashcardId]);
    return rows[0];
  },

  /** Insert or replace the card's state; `due_today` says whether it comes back before today ends. */
  async saveState(tz, flashcardId, s, db) {
    const { rows } = await db.query(
      `INSERT INTO card_reviews (flashcard_id, due, stability, difficulty, scheduled_days, learning_steps, reps, lapses, state, last_review)
       VALUES ($2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
       ON CONFLICT (flashcard_id) DO UPDATE SET
         due = EXCLUDED.due, stability = EXCLUDED.stability, difficulty = EXCLUDED.difficulty,
         scheduled_days = EXCLUDED.scheduled_days, learning_steps = EXCLUDED.learning_steps, reps = EXCLUDED.reps,
         lapses = EXCLUDED.lapses, state = EXCLUDED.state, last_review = EXCLUDED.last_review
       RETURNING *, due < ${DAY_END} AS due_today`,
      [tz, flashcardId, s.due, s.stability, s.difficulty, s.scheduled_days, s.learning_steps, s.reps, s.lapses, s.state, s.last_review],
    );
    return rows[0];
  },

  insertLog: (flashcardId, l, db) =>
    db.query(
      `INSERT INTO review_logs (flashcard_id, rating, state, due, stability, difficulty, scheduled_days, learning_steps, reviewed_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [flashcardId, l.rating, l.state, l.due, l.stability, l.difficulty, l.scheduled_days, l.learning_steps, l.reviewed_at],
    ),
};

module.exports = reviewRepository;
