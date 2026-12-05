const { transaction } = require('../../core/db');
const { HttpError } = require('../../core/errors');
const { isImage, truncateForAi } = require('../../infrastructure/documents');
const uploadService = require('../uploads/upload.service');
const deckRepository = require('../decks/deck.repository');
const flashcardRepository = require('../flashcards/flashcard.repository');
const exerciseRepository = require('../exercises/exercise.repository');
const quizService = require('../quizzes/quiz.service');
const ai = require('./generation.ai');
const { log } = require('../../core/logger');

const today = () => new Date().toLocaleDateString('vi-VN');
const sourceNote = (files) => `Auto-generated from: ${files.map((f) => f.original_name).join(', ')}`;

/**
 * Run `generate({ text } | { image })` on every file in parallel and merge the results.
 * Files that fail are marked as errors and skipped, so one bad file does not sink the batch.
 * When nothing at all comes out, throws 422 naming each file and why (shown to the user).
 */
async function generateFromFiles(files, maxChars, generate, nothingFound) {
  const results = await Promise.allSettled(
    files.map(async (file) => {
      const { content, text } = await uploadService.readContent(file);
      const input = isImage(file.file_type)
        ? { image: { buffer: content, mimeType: file.file_type } }
        : { text: truncateForAi(text, maxChars) };
      log('Generating from file', { file: file.original_name, storedChars: text?.length ?? 0, sentChars: input.text?.length ?? 0 });
      const items = await generate(input);
      log('Generated from file', { file: file.original_name, items: items.length });
      return items;
    }),
  );

  const ok = [];
  const failed = [];
  const reasons = [];
  results.forEach((r, i) => {
    const name = files[i].original_name;
    if (r.status === 'fulfilled') {
      ok.push(files[i].id);
      if (!r.value.length) reasons.push(`${name}: the AI found nothing to extract`);
      return;
    }
    failed.push(files[i].id);
    reasons.push(`${name}: ${r.reason?.message}`);
    log('❌ Could not process file', { file: name, error: r.reason?.message });
  });
  await Promise.all([uploadService.markProcessed(ok), uploadService.markFailed(failed)]);

  const items = results.flatMap((r) => (r.status === 'fulfilled' ? r.value : []));
  if (!items.length) throw new HttpError(422, `${nothingFound} — ${reasons.join('; ')}`);
  return items;
}

/** Exercises are a bonus: failures are logged and the deck is kept. */
async function addExercises(cards) {
  try {
    const cardByWord = new Map(cards.map((c) => [c.word.toLowerCase(), c]));
    const exercises = (await ai.generateExercises(cards.slice(0, 20)))
      .filter((ex) => cardByWord.has(ex.word.toLowerCase()))
      .map((ex) => ({ ...ex, flashcard_id: cardByWord.get(ex.word.toLowerCase()).id }));
    await exerciseRepository.createMany(exercises);
    return exercises.length;
  } catch (err) {
    log('Exercise generation failed (non-fatal)', { error: err.message });
    return 0;
  }
}

const generationService = {
  /** Uploaded files → a new deck of flashcards (+ AI exercises). */
  async generateDeck({ file_ids, deck_name }) {
    const files = await uploadService.findMany(file_ids);
    const cards = await generateFromFiles(files, 12_000, ai.generateFlashcards, 'Could not extract any vocabulary');

    const { deck, savedCards } = await transaction(async (db) => {
      const deck = await deckRepository.create({ name: deck_name || `Imported ${today()}`, description: sourceNote(files) }, db);
      await uploadService.linkToDeck(files.map((f) => f.id), deck.id, db);
      return { deck, savedCards: await flashcardRepository.createMany(deck.id, cards, db) };
    });

    const exercisesCount = await addExercises(savedCards);
    return { deck, flashcards_count: savedCards.length, exercises_count: exercisesCount };
  },

  /** Uploaded files → a new quiz bank of multiple-choice questions. */
  async generateQuiz({ file_ids, title }) {
    const files = await uploadService.findMany(file_ids);
    const questions = await generateFromFiles(files, 300_000, ai.generateQuizQuestions, 'Could not extract any quiz questions');

    const quizBank = await quizService.createWithQuestions(
      { title: title || `Quiz Bank ${today()}`, description: sourceNote(files) },
      questions,
    );
    return { quizBank, questions_count: questions.length };
  },
};

module.exports = generationService;
