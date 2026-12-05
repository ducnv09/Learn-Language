const generationService = require('./generation.service');

const generationController = {
  async generateDeck(req, res) {
    res.json({ message: 'Processing complete!', ...(await generationService.generateDeck(req.valid.body)) });
  },

  async generateQuiz(req, res) {
    res.json({ message: 'Quiz generation complete!', ...(await generationService.generateQuiz(req.valid.body)) });
  },
};

module.exports = generationController;
