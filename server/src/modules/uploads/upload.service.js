const fs = require('fs');
const { badRequest, notFound, HttpError } = require('../../core/errors');
const { isImage, extractTextFromFile } = require('../../infrastructure/documents');
const uploadRepository = require('./upload.repository');
const { log, memory } = require('../../core/logger');

// Gemini accepts inline images up to about 20MB per request.
const MAX_IMAGE_MB = 20;

// busboy decodes multipart filenames as latin1; restore UTF-8 (Vietnamese names) unless already decoded.
const isAlreadyUnicode = (name) => [...name].some((ch) => ch.charCodeAt(0) > 0xff);
const decodeName = (name) => (isAlreadyUnicode(name) ? name : Buffer.from(name, 'latin1').toString('utf8'));

/** Turn one temp file from multer into what generation needs: image bytes, or extracted text. */
async function prepare(file) {
  const name = decodeName(file.originalname);
  if (isImage(file.mimetype)) {
    if (file.size > MAX_IMAGE_MB * 1024 * 1024) throw new HttpError(413, `"${name}": images can be at most ${MAX_IMAGE_MB}MB`);
    return { original_name: name, file_type: file.mimetype, file_size: file.size, content: await fs.promises.readFile(file.path) };
  }
  const started = Date.now();
  const text = await extractTextFromFile(file.path, file.mimetype);
  log('Extracted text', {
    file: name,
    sizeMB: (file.size / 1048576).toFixed(1),
    chars: text.length,
    ms: Date.now() - started,
    mem: memory(),
    preview: text.slice(0, 160).replace(/\s+/g, ' '),
  });
  if (!text.trim()) throw badRequest(`"${name}": no readable text found`);
  return { original_name: name, file_type: file.mimetype, file_size: file.size, text_content: text };
}

const uploadService = {
  /**
   * Read each uploaded file once: keep image bytes or the document's extracted text in the
   * database, never the original file. Temp files are always deleted.
   */
  async store(files) {
    if (!files?.length) throw badRequest('No files uploaded');
    try {
      const prepared = [];
      for (const file of files) prepared.push(await prepare(file)); // one at a time to bound memory
      return await Promise.all(prepared.map((p) => uploadRepository.create(p)));
    } finally {
      await Promise.all(files.map((f) => fs.promises.rm(f.path, { force: true })));
    }
  },

  /** Uploaded file records for `ids`, in the order requested. */
  async findMany(ids) {
    const rows = await uploadRepository.findByIds(ids);
    if (!rows.length) throw notFound('Uploaded files');
    const byId = new Map(rows.map((r) => [r.id, r]));
    return ids.map((id) => byId.get(id)).filter(Boolean);
  },

  /** `{ content }` (image bytes) or `{ text }` (document text) saved at upload time. */
  async readContent(file) {
    const row = await uploadRepository.readContent(file.id);
    if (!row?.content && !row?.text_content) throw badRequest(`"${file.original_name}" was already processed; upload it again`);
    return { content: row.content, text: row.text_content };
  },

  async markProcessed(ids) {
    await Promise.all([uploadRepository.setStatus(ids, 'processed'), uploadRepository.clearContent(ids)]);
  },

  markFailed: (ids) => uploadRepository.setStatus(ids, 'error'),
  linkToDeck: (ids, deckId, db) => uploadRepository.linkToDeck(ids, deckId, db),
};

module.exports = uploadService;
