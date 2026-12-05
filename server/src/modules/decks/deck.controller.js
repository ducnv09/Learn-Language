const deckService = require('./deck.service');

const deckController = {
  list: async (req, res) => res.json(await deckService.list()),
  get: async (req, res) => res.json(await deckService.get(req.valid.params.id)),
  create: async (req, res) => res.status(201).json(await deckService.create(req.valid.body)),
  update: async (req, res) => res.json(await deckService.update(req.valid.params.id, req.valid.body)),

  async remove(req, res) {
    await deckService.remove(req.valid.params.id);
    res.json({ message: 'Deck deleted' });
  },

  async removeMany(req, res) {
    const count = await deckService.removeMany(req.valid.body.ids);
    res.json({ message: 'Decks deleted', count });
  },
};

module.exports = deckController;
