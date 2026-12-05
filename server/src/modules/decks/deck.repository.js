const { pool } = require('../../core/db');

const deckRepository = {
  async findAll() {
    const { rows } = await pool.query(
      `SELECT d.*, COUNT(f.id)::int AS card_count
       FROM decks d LEFT JOIN flashcards f ON f.deck_id = d.id
       GROUP BY d.id ORDER BY d.updated_at DESC`,
    );
    return rows;
  },

  async findById(id) {
    const { rows } = await pool.query('SELECT * FROM decks WHERE id = $1', [id]);
    return rows[0];
  },

  async create({ name, description }, db = pool) {
    const { rows } = await db.query('INSERT INTO decks (name, description) VALUES ($1, $2) RETURNING *', [name, description ?? null]);
    return rows[0];
  },

  /** Only fields that are present (not undefined) are changed. */
  async update(id, { name, description }) {
    const { rows } = await pool.query(
      `UPDATE decks SET name = COALESCE($1, name), description = CASE WHEN $2::boolean THEN $3 ELSE description END,
         updated_at = NOW()
       WHERE id = $4 RETURNING *`,
      [name ?? null, description !== undefined, description ?? null, id],
    );
    return rows[0];
  },

  async deleteMany(ids) {
    const { rows } = await pool.query('DELETE FROM decks WHERE id = ANY($1::int[]) RETURNING id', [ids]);
    return rows.length;
  },
};

module.exports = deckRepository;
