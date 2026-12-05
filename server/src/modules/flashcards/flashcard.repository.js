const { pool, insertMany } = require('../../core/db');

const COLUMNS = ['deck_id', 'word', 'definition', 'translation', 'pronunciation', 'example_sentence'];
const toRow = (deckId, c) => [deckId, c.word, c.definition ?? null, c.translation ?? null, c.pronunciation ?? null, c.example_sentence ?? null];

const flashcardRepository = {
  async findByDeck(deckId) {
    const { rows } = await pool.query('SELECT * FROM flashcards WHERE deck_id = $1 ORDER BY created_at, id', [deckId]);
    return rows;
  },

  async create(deckId, card) {
    const [row] = await insertMany(pool, 'flashcards', COLUMNS, [toRow(deckId, card)]);
    return row;
  },

  createMany: (deckId, cards, db = pool) => insertMany(db, 'flashcards', COLUMNS, cards.map((c) => toRow(deckId, c))),

  async update(id, c) {
    const { rows } = await pool.query(
      `UPDATE flashcards SET word = $1, definition = $2, translation = $3, pronunciation = $4, example_sentence = $5
       WHERE id = $6 RETURNING *`,
      [c.word, c.definition, c.translation, c.pronunciation, c.example_sentence, id],
    );
    return rows[0];
  },

  async deleteMany(ids) {
    const { rows } = await pool.query('DELETE FROM flashcards WHERE id = ANY($1::int[]) RETURNING id', [ids]);
    return rows.length;
  },
};

module.exports = flashcardRepository;
