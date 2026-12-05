const { Router } = require('express');
const { validate } = require('../../core/middleware/validate');
const { generateDeck, generateQuiz } = require('./generation.schema');
const controller = require('./generation.controller');

const router = Router();

router.post('/process', validate({ body: generateDeck }), controller.generateDeck);
router.post('/quizzes/process', validate({ body: generateQuiz }), controller.generateQuiz);

module.exports = router;
