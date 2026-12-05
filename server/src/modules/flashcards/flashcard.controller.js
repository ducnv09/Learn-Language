const flashcardService = require('./flashcard.service');

const flashcardController = {
  listByDeck: async (req, res) => res.json(await flashcardService.listByDeck(req.valid.params.deckId)),
  create: async (req, res) => res.status(201).json(await flashcardService.create(req.valid.body)),
  update: async (req, res) => res.json(await flashcardService.update(req.valid.params.id, req.valid.body)),

  async remove(req, res) {
    await flashcardService.remove(req.valid.params.id);
    res.json({ message: 'Flashcard deleted' });
  },

  async removeMany(req, res) {
    const count = await flashcardService.removeMany(req.valid.body.ids);
    res.json({ message: 'Flashcards deleted', count });
  },
};

module.exports = flashcardController;
