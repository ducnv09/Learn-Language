const { Router } = require('express');
const { validate, idParams } = require('../../core/middleware/validate');
const { attemptParams, startAttempt, answer } = require('./attempt.schema');
const controller = require('./attempt.controller');

// Mounted under /quizzes next to the quiz routes.
const router = Router();

router.get('/:id/progress', validate({ params: idParams }), controller.progress);
router.post('/:id/attempts', validate({ params: idParams, body: startAttempt }), controller.start);
router.post('/attempts/:attemptId/answers', validate({ params: attemptParams, body: answer }), controller.answer);
router.post('/attempts/:attemptId/finish', validate({ params: attemptParams }), controller.finish);

module.exports = router;
