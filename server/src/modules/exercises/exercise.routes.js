const { Router } = require('express');
const { validate } = require('../../core/middleware/validate');
const { deckParams } = require('../flashcards/flashcard.schema');
const controller = require('./exercise.controller');

const router = Router();

router.get('/deck/:deckId', validate({ params: deckParams }), controller.listByDeck);

module.exports = router;
