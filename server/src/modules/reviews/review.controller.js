const { reviewService } = require('./review.service');

const reviewController = {
  counts: async (req, res) => res.json(await reviewService.counts()),
  due: async (req, res) => res.json(await reviewService.queue(req.valid.query)),
  rate: async (req, res) => res.json(await reviewService.rate(req.valid.params.flashcardId, req.valid.body.rating)),
};

module.exports = reviewController;
