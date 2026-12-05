const { z } = require('zod');
const { id } = require('../../core/middleware/validate');

/** GET /reviews/due?deck_id=3&limit=200 — deck_id omitted = all decks. */
const dueQuery = z.object({
  deck_id: id.optional(),
  limit: z.coerce.number().int().min(1).max(500).default(300),
});

const rateParams = z.object({ flashcardId: id });

/** 1 Again (forgot), 2 Hard, 3 Good, 4 Easy. */
const rateBody = z.object({
  rating: z.number({ error: 'rating must be a number from 1 to 4' }).int().min(1, 'rating must be 1–4').max(4, 'rating must be 1–4'),
});

module.exports = { dueQuery, rateParams, rateBody };
