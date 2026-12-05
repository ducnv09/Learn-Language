const { pool, insertMany } = require('../../core/db');

const exerciseRepository = {
  async findByDeck(deckId) {
    const { rows } = await pool.query(
      `SELECT e.* FROM exercises e JOIN flashcards f ON f.id = e.flashcard_id
       WHERE f.deck_id = $1 ORDER BY e.created_at, e.id`,
      [deckId],
    );
    return rows;
  },

  /** `exercises`: [{ flashcard_id, type, question, options, correct_answer }] */
  createMany: (exercises, db = pool) =>
    insertMany(
      db,
      'exercises',
      ['flashcard_id', 'type', 'question', 'options', 'correct_answer'],
      exercises.map((e) => [e.flashcard_id, e.type, e.question, JSON.stringify(e.options), e.correct_answer]),
    ),
};

module.exports = exerciseRepository;
