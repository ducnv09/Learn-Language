const { z } = require('zod');

const updateQuiz = z.object({
  title: z.string().trim().min(1, 'Title is required').max(255),
  description: z.string().trim().max(5000).nullish(),
});

const question = z
  .object({
    question_text: z.string().trim().min(1, 'Question text is required'),
    options: z.array(z.string()).min(2, 'A question needs at least 2 options'),
    correct_answers: z.array(z.number().int().nonnegative()).min(1, 'Mark at least one correct answer'),
    explanation: z.string().nullish().transform((v) => v ?? ''),
  })
  .refine((q) => q.correct_answers.every((i) => i < q.options.length), {
    message: 'Correct answer index is out of range',
    path: ['correct_answers'],
  });

const replaceQuestions = z.object({ questions: z.array(question).default([]) });

module.exports = { updateQuiz, question, replaceQuestions };
