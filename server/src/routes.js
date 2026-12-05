const { Router } = require('express');

/** Every module's router, mounted under /api. Add new modules here. */
const api = Router();

api.use('/', require('./modules/generation/generation.routes')); // POST /process, POST /quizzes/process
api.use('/decks', require('./modules/decks/deck.routes'));
api.use('/flashcards', require('./modules/flashcards/flashcard.routes'));
api.use('/exercises', require('./modules/exercises/exercise.routes'));
api.use('/quizzes', require('./modules/quiz-attempts/attempt.routes')); // progress, attempts, answers
api.use('/quizzes', require('./modules/quizzes/quiz.routes'));
api.use('/reviews', require('./modules/reviews/review.routes'));
api.use('/upload', require('./modules/uploads/upload.routes'));

module.exports = api;
