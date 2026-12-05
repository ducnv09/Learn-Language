const { GoogleGenerativeAI } = require('@google/generative-ai');
const { gemini } = require('../../config/env');
const { HttpError } = require('../../core/errors');
const { log } = require('../../core/logger');

// JSON mode: the model is constrained to emit valid JSON (free-form answers sometimes
// broke mid-way, e.g. an unquoted "/ɡɪv/" value, which failed the whole generation).
const model = new GoogleGenerativeAI(gemini.apiKey).getGenerativeModel({
  model: gemini.model,
  generationConfig: { responseMimeType: 'application/json' },
});

/**
 * Send a prompt (plus an optional image `{ buffer, mimeType }`) and return the JSON array the model produced.
 * Throws 502 when the model answers with anything that is not a JSON array.
 */
async function generateJsonArray(prompt, image) {
  const started = Date.now();
  const parts = image ? [prompt, { inlineData: { data: image.buffer.toString('base64'), mimeType: image.mimeType } }] : prompt;
  const text = (await model.generateContent(parts)).response.text().trim();
  const cleaned = text.replace(/^```(?:json)?\s*/, '').replace(/\s*```$/, '');

  try {
    const data = JSON.parse(cleaned);
    if (!Array.isArray(data)) throw new Error('not an array');
    log('🤖 Gemini answered', { items: data.length, promptChars: prompt.length, image: Boolean(image), s: ((Date.now() - started) / 1000).toFixed(1) });
    return data;
  } catch (err) {
    log('❌ Gemini returned invalid JSON', { error: err.message, answerChars: text.length, start: text.slice(0, 300) });
    throw new HttpError(502, 'AI returned invalid data. Please try again.');
  }
}

module.exports = { generateJsonArray };
