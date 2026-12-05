const { GoogleGenerativeAI } = require('@google/generative-ai');
const { gemini } = require('../../config/env');
const { HttpError } = require('../../core/errors');

const model = new GoogleGenerativeAI(gemini.apiKey).getGenerativeModel({ model: gemini.model });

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
    console.log(`🤖 Gemini returned ${data.length} items in ${((Date.now() - started) / 1000).toFixed(1)}s`);
    return data;
  } catch (err) {
    console.error('❌ Gemini returned invalid JSON:', err.message, '\n', text.slice(0, 500));
    throw new HttpError(502, 'AI returned invalid data. Please try again.');
  }
}

module.exports = { generateJsonArray };
