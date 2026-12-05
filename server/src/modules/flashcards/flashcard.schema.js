const { z } = require('zod');
const { id } = require('../../core/middleware/validate');

const optionalText = z.string().trim().nullish().transform((v) => v || null);

const flashcardFields = z.object({
  word: z.string().trim().min(1, 'word is required').max(255),
  definition: optionalText,
  translation: optionalText,
  pronunciation: optionalText,
  example_sentence: optionalText,
});

const createFlashcard = flashcardFields.extend({ deck_id: id });
const updateFlashcard = flashcardFields;
const deckParams = z.object({ deckId: id });

module.exports = { createFlashcard, updateFlashcard, deckParams };
