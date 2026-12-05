const { orNotFound } = require('../../core/errors');
const deckRepository = require('./deck.repository');

const deckService = {
  list: () => deckRepository.findAll(),
  get: async (id) => orNotFound(await deckRepository.findById(id), 'Deck'),
  create: (data) => deckRepository.create(data),
  update: async (id, changes) => orNotFound(await deckRepository.update(id, changes), 'Deck'),

  async remove(id) {
    if (!(await deckRepository.deleteMany([id]))) orNotFound(null, 'Deck');
  },

  /** Flashcards and their exercises go with ON DELETE CASCADE. */
  removeMany: (ids) => deckRepository.deleteMany(ids),
};

module.exports = deckService;
