const { orNotFound } = require('../../core/errors');
const deckService = require('../decks/deck.service');
const flashcardRepository = require('./flashcard.repository');

const flashcardService = {
  listByDeck: (deckId) => flashcardRepository.findByDeck(deckId),

  async create({ deck_id, ...card }) {
    await deckService.get(deck_id); // 404 if the deck does not exist
    return flashcardRepository.create(deck_id, card);
  },

  update: async (id, card) => orNotFound(await flashcardRepository.update(id, card), 'Flashcard'),

  async remove(id) {
    if (!(await flashcardRepository.deleteMany([id]))) orNotFound(null, 'Flashcard');
  },

  removeMany: (ids) => flashcardRepository.deleteMany(ids),
};

module.exports = flashcardService;
