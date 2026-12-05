const { pool } = require('../../core/db');

const uploadRepository = {
  async create({ original_name, minio_key, file_type, file_size }) {
    const { rows } = await pool.query(
      `INSERT INTO uploaded_files (original_name, minio_key, file_type, file_size)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [original_name, minio_key, file_type, file_size],
    );
    return rows[0];
  },

  async findByIds(ids) {
    const { rows } = await pool.query('SELECT * FROM uploaded_files WHERE id = ANY($1::int[])', [ids]);
    return rows;
  },

  setStatus: (ids, status) => (ids.length ? pool.query('UPDATE uploaded_files SET status = $1 WHERE id = ANY($2::int[])', [status, ids]) : null),

  linkToDeck: (ids, deckId, db = pool) => db.query('UPDATE uploaded_files SET deck_id = $1 WHERE id = ANY($2::int[])', [deckId, ids]),
};

module.exports = uploadRepository;
