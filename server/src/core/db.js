const { Pool } = require('pg');
const config = require('../config/env');

const pool = new Pool({ connectionString: config.databaseUrl });

pool.on('error', (err) => console.error('Postgres idle client error:', err.message));

/** Run `fn(client)` inside BEGIN/COMMIT; any throw rolls everything back. */
async function transaction(fn) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

/**
 * Multi-row INSERT ... VALUES (...), (...) RETURNING *.
 * `rows` is an array of value arrays matching `columns`.
 */
async function insertMany(db, table, columns, rows) {
  if (!rows.length) return [];
  const params = [];
  const values = rows.map((row) => `(${row.map((v) => `$${params.push(v)}`).join(', ')})`);
  const sql = `INSERT INTO ${table} (${columns.join(', ')}) VALUES ${values.join(', ')} RETURNING *`;
  return (await db.query(sql, params)).rows;
}

// Idempotent schema tweaks for databases created before they were added to db/init.sql.
const MIGRATIONS = [
  'CREATE INDEX IF NOT EXISTS idx_flashcards_deck_id ON flashcards(deck_id)',
  'CREATE INDEX IF NOT EXISTS idx_exercises_flashcard_id ON exercises(flashcard_id)',
  'CREATE INDEX IF NOT EXISTS idx_questions_quiz_bank_id ON questions(quiz_bank_id)',
  'CREATE INDEX IF NOT EXISTS idx_uploaded_files_deck_id ON uploaded_files(deck_id)',
];

async function migrate() {
  for (const sql of MIGRATIONS) await pool.query(sql);
}

module.exports = { pool, transaction, insertMany, migrate };
