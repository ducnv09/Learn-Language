const { Router } = require('express');
const { validate, idParams, idList } = require('../../core/middleware/validate');
const { createDeck, updateDeck } = require('./deck.schema');
const controller = require('./deck.controller');

const router = Router();

router.get('/', controller.list);
router.post('/', validate({ body: createDeck }), controller.create);
router.post('/bulk-delete', validate({ body: idList }), controller.removeMany);
router.get('/:id', validate({ params: idParams }), controller.get);
router.put('/:id', validate({ params: idParams, body: updateDeck }), controller.update);
router.delete('/:id', validate({ params: idParams }), controller.remove);

module.exports = router;
