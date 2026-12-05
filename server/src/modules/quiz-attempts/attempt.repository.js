const { pool } = require('../../core/db');

const attemptRepository = {
  async findLatest(bankId) {
    const { rows } = await pool.query('SELECT * FROM quiz_attempts WHERE quiz_bank_id = $1 ORDER BY id DESC LIMIT 1', [bankId]);
    return rows[0];
  },

  async findById(id) {
    const { rows } = await pool.query('SELECT * FROM quiz_attempts WHERE id = $1', [id]);
    return rows[0];
  },

  async create(bankId, plan) {
    const { rows } = await pool.query(
      'INSERT INTO quiz_attempts (quiz_bank_id, mode, question_ids, option_orders) VALUES ($1, $2, $3, $4) RETURNING *',
      [bankId, plan.mode, JSON.stringify(plan.question_ids), JSON.stringify(plan.option_orders)],
    );
    return rows[0];
  },

  async finish(id) {
    const { rows } = await pool.query('UPDATE quiz_attempts SET finished_at = COALESCE(finished_at, NOW()) WHERE id = $1 RETURNING *', [id]);
    return rows[0];
  },

  async findAnswers(attemptId) {
    const { rows } = await pool.query(
      'SELECT question_id, selected, is_correct FROM quiz_answers WHERE attempt_id = $1 ORDER BY answered_at',
      [attemptId],
    );
    return rows;
  },

  /** Latest answer to each question of the bank, over all attempts: { question_id, is_correct }[]. */
  async findLastResults(bankId) {
    const { rows } = await pool.query(
      `SELECT DISTINCT ON (a.question_id) a.question_id, a.is_correct
       FROM quiz_answers a JOIN quiz_attempts t ON t.id = a.attempt_id
       WHERE t.quiz_bank_id = $1
       ORDER BY a.question_id, a.answered_at DESC`,
      [bankId],
    );
    return rows;
  },

  async findQuestion(id) {
    const { rows } = await pool.query('SELECT * FROM questions WHERE id = $1', [id]);
    return rows[0];
  },

  /** First answer wins: answering the same question again returns the stored one. */
  async saveAnswer(attemptId, questionId, selected, isCorrect) {
    const { rows } = await pool.query(
      `INSERT INTO quiz_answers (attempt_id, question_id, selected, is_correct) VALUES ($1, $2, $3, $4)
       ON CONFLICT (attempt_id, question_id) DO NOTHING
       RETURNING question_id, selected, is_correct`,
      [attemptId, questionId, JSON.stringify(selected), isCorrect],
    );
    if (rows[0]) return rows[0];
    const existing = await pool.query(
      'SELECT question_id, selected, is_correct FROM quiz_answers WHERE attempt_id = $1 AND question_id = $2',
      [attemptId, questionId],
    );
    return existing.rows[0];
  },
};

module.exports = attemptRepository;
