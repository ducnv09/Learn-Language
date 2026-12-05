const attemptService = require('./attempt.service');

const attemptController = {
  progress: async (req, res) => res.json(await attemptService.progress(req.valid.params.id)),
  start: async (req, res) => res.status(201).json(await attemptService.start(req.valid.params.id, req.valid.body)),
  answer: async (req, res) => res.json(await attemptService.answer(req.valid.params.attemptId, req.valid.body)),
  finish: async (req, res) => res.json(await attemptService.finish(req.valid.params.attemptId)),
};

module.exports = attemptController;
