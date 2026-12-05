const quizService = require('./quiz.service');

const quizController = {
  list: async (req, res) => res.json(await quizService.list()),
  get: async (req, res) => res.json(await quizService.get(req.valid.params.id)),
  update: async (req, res) => res.json(await quizService.update(req.valid.params.id, req.valid.body)),
  listQuestions: async (req, res) => res.json(await quizService.listQuestions(req.valid.params.id)),

  async replaceQuestions(req, res) {
    await quizService.replaceQuestions(req.valid.params.id, req.valid.body.questions);
    res.json({ message: 'Questions updated' });
  },

  async remove(req, res) {
    await quizService.remove(req.valid.params.id);
    res.json({ message: 'Quiz bank deleted' });
  },
};

module.exports = quizController;
