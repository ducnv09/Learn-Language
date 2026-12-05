const fs = require('fs');
const path = require('path');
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

const SCHEMA_FILE = path.join(__dirname, '../../db/schema.sql');

/** Create or update tables and indexes. schema.sql is idempotent, so this runs on every start. */
async function migrate() {
  await pool.query(fs.readFileSync(SCHEMA_FILE, 'utf8'));
}

module.exports = { pool, transaction, insertMany, migrate };
