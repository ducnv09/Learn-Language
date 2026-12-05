const { pool, insertMany } = require('../../core/db');

const QUESTION_COLUMNS = ['quiz_bank_id', 'question_text', 'options', 'correct_answers', 'explanation', 'question_type'];

/** question_type is derived, never trusted from input. */
const questionRow = (bankId, q) => [
  bankId,
  q.question_text,
  JSON.stringify(q.options),
  JSON.stringify(q.correct_answers),
  q.explanation ?? '',
  q.correct_answers.length > 1 ? 'MULTIPLE_CHOICE' : 'SINGLE_CHOICE',
];

const quizRepository = {
  async findAll() {
    const { rows } = await pool.query(
      `SELECT qb.*, COUNT(q.id)::int AS question_count
       FROM quiz_banks qb LEFT JOIN questions q ON q.quiz_bank_id = qb.id
       GROUP BY qb.id ORDER BY qb.updated_at DESC`,
    );
    return rows;
  },

  async findById(id, db = pool) {
    const { rows } = await db.query('SELECT * FROM quiz_banks WHERE id = $1', [id]);
    return rows[0];
  },

  async create({ title, description }, db = pool) {
    const { rows } = await db.query('INSERT INTO quiz_banks (title, description) VALUES ($1, $2) RETURNING *', [title, description ?? null]);
    return rows[0];
  },

  async update(id, { title, description }) {
    const { rows } = await pool.query(
      'UPDATE quiz_banks SET title = $1, description = $2, updated_at = NOW() WHERE id = $3 RETURNING *',
      [title, description ?? null, id],
    );
    return rows[0];
  },

  touch: (id, db = pool) => db.query('UPDATE quiz_banks SET updated_at = NOW() WHERE id = $1', [id]),

  async delete(id, db = pool) {
    const { rows } = await db.query('DELETE FROM quiz_banks WHERE id = $1 RETURNING id', [id]);
    return rows.length > 0;
  },

  async findQuestions(bankId) {
    const { rows } = await pool.query('SELECT * FROM questions WHERE quiz_bank_id = $1 ORDER BY id', [bankId]);
    return rows;
  },

  createQuestions: (bankId, questions, db = pool) => insertMany(db, 'questions', QUESTION_COLUMNS, questions.map((q) => questionRow(bankId, q))),

  deleteQuestions: (bankId, db = pool) => db.query('DELETE FROM questions WHERE quiz_bank_id = $1', [bankId]),
};

module.exports = quizRepository;
