const { transaction } = require('../../core/db');
const { orNotFound } = require('../../core/errors');
const quizRepository = require('./quiz.repository');

const quizService = {
  list: () => quizRepository.findAll(),
  get: async (id) => orNotFound(await quizRepository.findById(id), 'Quiz bank'),
  update: async (id, data) => orNotFound(await quizRepository.update(id, data), 'Quiz bank'),

  async listQuestions(id) {
    await quizService.get(id);
    return quizRepository.findQuestions(id);
  },

  /** Create a bank with its questions in one transaction (used by AI generation). */
  createWithQuestions: (bank, questions) =>
    transaction(async (db) => {
      const created = await quizRepository.create(bank, db);
      await quizRepository.createQuestions(created.id, questions, db);
      return created;
    }),

  /** Replace every question atomically: if anything fails, the old questions stay. */
  replaceQuestions: (id, questions) =>
    transaction(async (db) => {
      orNotFound(await quizRepository.findById(id, db), 'Quiz bank');
      await quizRepository.deleteQuestions(id, db);
      await quizRepository.createQuestions(id, questions, db);
      await quizRepository.touch(id, db);
    }),

  remove: (id) =>
    transaction(async (db) => {
      // Explicit delete: databases created from older schemas lack ON DELETE CASCADE on questions.
      await quizRepository.deleteQuestions(id, db);
      orNotFound(await quizRepository.delete(id, db), 'Quiz bank');
    }),
};

module.exports = quizService;
