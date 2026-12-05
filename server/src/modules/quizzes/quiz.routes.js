const { Router } = require('express');
const { validate, idParams } = require('../../core/middleware/validate');
const { updateQuiz, replaceQuestions } = require('./quiz.schema');
const controller = require('./quiz.controller');

const router = Router();

router.get('/', controller.list);
router.get('/:id', validate({ params: idParams }), controller.get);
router.put('/:id', validate({ params: idParams, body: updateQuiz }), controller.update);
router.delete('/:id', validate({ params: idParams }), controller.remove);
router.get('/:id/questions', validate({ params: idParams }), controller.listQuestions);
router.put('/:id/questions', validate({ params: idParams, body: replaceQuestions }), controller.replaceQuestions);

module.exports = router;
