const { Router } = require('express');
const { validate } = require('../../core/middleware/validate');
const { dueQuery, rateParams, rateBody } = require('./review.schema');
const controller = require('./review.controller');

const router = Router();

router.get('/counts', controller.counts); // due today, overall and per deck
router.get('/due', validate({ query: dueQuery }), controller.due); // study queue (?deck_id=)
router.post('/:flashcardId', validate({ params: rateParams, body: rateBody }), controller.rate);

module.exports = router;
