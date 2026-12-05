const exerciseRepository = require('./exercise.repository');

const exerciseService = {
  listByDeck: (deckId) => exerciseRepository.findByDeck(deckId),
};

module.exports = exerciseService;
