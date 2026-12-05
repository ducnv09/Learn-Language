const { z } = require('zod');
const { id } = require('../../core/middleware/validate');

const fileIds = z.array(id).min(1, 'file_ids must not be empty').max(10);
const optionalName = z.string().trim().max(255).optional().transform((v) => v || undefined);

const generateDeck = z.object({ file_ids: fileIds, deck_name: optionalName });
const generateQuiz = z.object({ file_ids: fileIds, title: optionalName });

module.exports = { generateDeck, generateQuiz };
