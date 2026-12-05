const exerciseService = require('./exercise.service');

const exerciseController = {
  listByDeck: async (req, res) => res.json(await exerciseService.listByDeck(req.valid.params.deckId)),
};

module.exports = exerciseController;
