const { z } = require('zod');
const { generateJsonArray } = require('../../infrastructure/ai/gemini.client');
const { log } = require('../../core/logger');
const prompts = require('./generation.prompts');

// The model's output is untrusted: keep only items that match the expected shape.
const keepValid = (schema, items) => {
  const valid = items.flatMap((item) => {
    const result = schema.safeParse(item);
    return result.success ? [result.data] : [];
  });
  if (valid.length < items.length) log('AI items dropped as malformed', { kept: valid.length, dropped: items.length - valid.length });
  return valid;
};

const optionalText = z.string().nullish().transform((v) => v ?? '');

const flashcardSchema = z.object({
  word: z.string().min(1),
  definition: z.string().min(1),
  translation: optionalText,
  pronunciation: optionalText,
  example_sentence: optionalText,
});

const exerciseSchema = z.object({
  word: z.string().default(''),
  type: z.enum(['multiple_choice', 'fill_blank']).catch('multiple_choice'),
  question: z.string().min(1),
  options: z.array(z.coerce.string()).nullish().transform((v) => v ?? null),
  correct_answer: z.coerce.string().min(1),
});

const quizQuestionSchema = z
  .object({
    questionText: z.string().min(1),
    options: z.array(z.coerce.string()).min(2),
    correctAnswers: z.array(z.coerce.number().int().nonnegative()).min(1),
    explanation: optionalText,
  })
  .refine((q) => q.correctAnswers.every((i) => i < q.options.length))
  .transform((q) => ({
    question_text: q.questionText,
    options: q.options,
    correct_answers: q.correctAnswers,
    explanation: q.explanation,
  }));

/** Flashcards from `{ text }` or an image `{ image: { buffer, mimeType } }`. */
const generateFlashcards = async (input) => keepValid(flashcardSchema, await generateJsonArray(prompts.flashcards(input), input.image));

/** Two exercises (multiple choice + fill in the blank) per flashcard. */
const generateExercises = async (cards) => (cards.length ? keepValid(exerciseSchema, await generateJsonArray(prompts.exercises(cards))) : []);

/** Multiple-choice questions from `{ text }` or `{ image }`. */
const generateQuizQuestions = async (input) => keepValid(quizQuestionSchema, await generateJsonArray(prompts.quiz(input), input.image));

module.exports = { generateFlashcards, generateExercises, generateQuizQuestions };
