const { badRequest, orNotFound } = require('../../core/errors');
const { log } = require('../../core/logger');
const quizService = require('../quizzes/quiz.service');
const attemptRepository = require('./attempt.repository');
const { planAttempt, grade } = require('./attempt.plan');

/**
 * Drop ids of questions that no longer exist (saving a quiz gives every question a new id;
 * their answers are already gone through ON DELETE CASCADE).
 */
function present(attempt, questionIds, answers) {
  const ids = attempt.question_ids.filter((id) => questionIds.has(id));
  const orders = Object.fromEntries(Object.entries(attempt.option_orders).filter(([id]) => questionIds.has(Number(id))));
  return { ...attempt, question_ids: ids, option_orders: orders, answers };
}

const attemptService = {
  /** The unfinished attempt to resume (if any) and each question's latest result. */
  async progress(bankId) {
    const questions = await quizService.listQuestions(bankId); // 404 when the bank is gone
    const ids = new Set(questions.map((q) => q.id));
    const [latest, last] = await Promise.all([attemptRepository.findLatest(bankId), attemptRepository.findLastResults(bankId)]);

    let attempt = null;
    if (latest && !latest.finished_at) {
      const resumed = present(latest, ids, await attemptRepository.findAnswers(latest.id));
      if (resumed.question_ids.length) attempt = resumed; // all of its questions were replaced: start fresh
    }
    return { attempt, last_results: Object.fromEntries(last.map((r) => [r.question_id, r.is_correct])) };
  },

  async start(bankId, options) {
    const questions = await quizService.listQuestions(bankId);
    const last = await attemptRepository.findLastResults(bankId);
    const plan = planAttempt(questions, Object.fromEntries(last.map((r) => [r.question_id, r.is_correct])), options);
    const attempt = await attemptRepository.create(bankId, plan);
    log('quiz attempt started', { quiz: bankId, attempt: attempt.id, mode: plan.mode, questions: plan.question_ids.length });
    return { ...attempt, answers: [] };
  },

  async answer(attemptId, { question_id: questionId, selected }) {
    const attempt = orNotFound(await attemptRepository.findById(attemptId), 'Attempt');
    if (attempt.finished_at) throw badRequest('This attempt is already finished');
    if (!attempt.question_ids.includes(questionId)) throw badRequest('Question is not part of this attempt');
    const question = orNotFound(await attemptRepository.findQuestion(questionId), 'Question');
    return attemptRepository.saveAnswer(attemptId, questionId, selected, grade(question, selected));
  },

  finish: async (attemptId) => orNotFound(await attemptRepository.finish(attemptId), 'Attempt'),
};

module.exports = attemptService;
