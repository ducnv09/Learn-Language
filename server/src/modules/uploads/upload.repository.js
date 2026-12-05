const { pool } = require('../../core/db');

const uploadRepository = {
  async create({ original_name, file_type, file_size, content = null, text_content = null }) {
    const { rows } = await pool.query(
      `INSERT INTO uploaded_files (original_name, file_type, file_size, content, text_content)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, original_name, file_type, file_size, status, uploaded_at`,
      [original_name, file_type, file_size, content, text_content],
    );
    return rows[0];
  },

  /** File records without their (possibly large) content. */
  async findByIds(ids) {
    const { rows } = await pool.query(
      'SELECT id, original_name, file_type, file_size, status FROM uploaded_files WHERE id = ANY($1::int[])',
      [ids],
    );
    return rows;
  },

  async readContent(id) {
    const { rows } = await pool.query('SELECT content, text_content FROM uploaded_files WHERE id = $1', [id]);
    return rows[0];
  },

  /** Free the stored bytes/text once generation no longer needs them. */
  clearContent: (ids) =>
    ids.length ? pool.query('UPDATE uploaded_files SET content = NULL, text_content = NULL WHERE id = ANY($1::int[])', [ids]) : null,

  setStatus: (ids, status) => (ids.length ? pool.query('UPDATE uploaded_files SET status = $1 WHERE id = ANY($2::int[])', [status, ids]) : null),

  linkToDeck: (ids, deckId, db = pool) => db.query('UPDATE uploaded_files SET deck_id = $1 WHERE id = ANY($2::int[])', [deckId, ids]),
};

module.exports = uploadRepository;
