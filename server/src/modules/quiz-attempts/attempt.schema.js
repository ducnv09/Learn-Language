const { z } = require('zod');
const { id } = require('../../core/middleware/validate');

const attemptParams = z.object({ attemptId: id });

const startAttempt = z.object({
  mode: z.enum(['all', 'wrong']).default('all'),
  shuffle_questions: z.boolean().default(false),
  shuffle_options: z.boolean().default(false),
});

/** `selected` holds indexes into the question's original (unshuffled) options. */
const answer = z.object({
  question_id: id,
  selected: z
    .array(z.number().int().nonnegative())
    .min(1, 'Select at least one option')
    .refine((s) => new Set(s).size === s.length, 'Selected options must not repeat'),
});

module.exports = { attemptParams, startAttempt, answer };
