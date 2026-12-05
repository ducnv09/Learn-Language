const { transaction } = require('../../core/db');
const { HttpError } = require('../../core/errors');
const { isImage, chunkText } = require('../../infrastructure/documents');
const { settleWithLimit } = require('../../core/concurrency');
const uploadService = require('../uploads/upload.service');
const deckRepository = require('../decks/deck.repository');
const flashcardRepository = require('../flashcards/flashcard.repository');
const exerciseRepository = require('../exercises/exercise.repository');
const quizService = require('../quizzes/quiz.service');
const ai = require('./generation.ai');
const { log } = require('../../core/logger');

const today = () => new Date().toLocaleDateString('vi-VN');
const sourceNote = (files) => `Auto-generated from: ${files.map((f) => f.original_name).join(', ')}`;

// AI calls running at once across all chunks of a request (free Gemini allows ~10/minute).
const AI_CONCURRENCY = 3;

/**
 * Split every file into AI-sized pieces (`chunkChars` each, at most `maxChunks` per file;
 * an image is one piece), run `generate({ text } | { image })` on all pieces with limited
 * concurrency, and merge the results in document order.
 *
 * A file counts as failed only if all its pieces failed, so one bad piece or file does not
 * sink the batch. When nothing at all comes out, throws 422 naming each file and why.
 */
async function generateFromFiles(files, { chunkChars, maxChunks }, generate, nothingFound) {
  const pieces = [];
  const reasons = [];
  const failed = new Set();

  for (const file of files) {
    try {
      const { content, text } = await uploadService.readContent(file);
      if (isImage(file.file_type)) {
        pieces.push({ file, index: 0, input: { image: { buffer: content, mimeType: file.file_type } } });
        continue;
      }
      const chunks = chunkText(text, chunkChars);
      if (chunks.length > maxChunks) {
        log('Document longer than the AI budget; extra text skipped', { file: file.original_name, chunks: chunks.length, used: maxChunks });
      }
      chunks.slice(0, maxChunks).forEach((chunk, index) => pieces.push({ file, index, input: { text: chunk } }));
      log('Generating from file', { file: file.original_name, storedChars: text.length, pieces: Math.min(chunks.length, maxChunks) });
    } catch (err) {
      failed.add(file);
      reasons.push(`${file.original_name}: ${err.message}`);
    }
  }

  const results = await settleWithLimit(pieces, AI_CONCURRENCY, async ({ file, index, input }) => {
    const items = await generate(input);
    log('Generated from piece', { file: file.original_name, piece: index + 1, items: items.length });
    return items;
  });

  for (const file of files) {
    if (failed.has(file)) continue;
    const own = results.filter((_, i) => pieces[i].file === file);
    const errors = own.filter((r) => r.status === 'rejected').map((r) => r.reason?.message);
    if (errors.length === own.length) {
      failed.add(file);
      reasons.push(`${file.original_name}: ${errors[0]}`);
      log('❌ Could not process file', { file: file.original_name, error: errors[0] });
    } else if (errors.length) {
      log('⚠️ Some pieces failed; keeping the rest', { file: file.original_name, failed: errors.length, of: own.length, error: errors[0] });
    } else if (own.every((r) => !r.value.length)) {
      reasons.push(`${file.original_name}: the AI found nothing to extract`);
    }
  }

  const ok = files.filter((f) => !failed.has(f)).map((f) => f.id);
  await Promise.all([uploadService.markProcessed(ok), uploadService.markFailed([...failed].map((f) => f.id))]);

  const items = results.flatMap((r) => (r.status === 'fulfilled' ? r.value : []));
  if (!items.length) throw new HttpError(422, `${nothingFound} — ${reasons.join('; ')}`);
  return items;
}

/** Keep the first card for each word (case-insensitive); chunks often repeat terms. */
function dedupeByWord(cards) {
  const seen = new Set();
  return cards.filter((card) => {
    const key = card.word.trim().toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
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
    // Long documents are read in ~12k-character pieces (up to 20 per file ≈ 240k characters):
    // short answers stay valid JSON and nothing after the first page is ignored.
    const cards = dedupeByWord(
      await generateFromFiles(files, { chunkChars: 12_000, maxChunks: 20 }, ai.generateFlashcards, 'Could not extract any vocabulary'),
    );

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
    // One piece per file: splitting could cut a question from its answers.
    const questions = await generateFromFiles(
      files,
      { chunkChars: 300_000, maxChunks: 1 },
      ai.generateQuizQuestions,
      'Could not extract any quiz questions',
    );

    const quizBank = await quizService.createWithQuestions(
      { title: title || `Quiz Bank ${today()}`, description: sourceNote(files) },
      questions,
    );
    return { quizBank, questions_count: questions.length };
  },
};

module.exports = generationService;
module.exports._internals = { dedupeByWord };
