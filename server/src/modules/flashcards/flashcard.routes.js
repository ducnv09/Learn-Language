const { Router } = require('express');
const { validate, idParams, idList } = require('../../core/middleware/validate');
const { createFlashcard, updateFlashcard, deckParams } = require('./flashcard.schema');
const controller = require('./flashcard.controller');

const router = Router();

router.get('/deck/:deckId', validate({ params: deckParams }), controller.listByDeck);
router.post('/', validate({ body: createFlashcard }), controller.create);
router.post('/bulk-delete', validate({ body: idList }), controller.removeMany);
router.put('/:id', validate({ params: idParams, body: updateFlashcard }), controller.update);
router.delete('/:id', validate({ params: idParams }), controller.remove);

module.exports = router;
