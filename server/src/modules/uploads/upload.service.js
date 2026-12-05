const crypto = require('crypto');
const path = require('path');
const { badRequest, notFound } = require('../../core/errors');
const storage = require('../../infrastructure/storage');
const uploadRepository = require('./upload.repository');

// busboy decodes multipart filenames as latin1; restore UTF-8 (Vietnamese names) unless already decoded.
const isAlreadyUnicode = (name) => [...name].some((ch) => ch.charCodeAt(0) > 0xff);
const decodeName = (name) => (isAlreadyUnicode(name) ? name : Buffer.from(name, 'latin1').toString('utf8'));

const uploadService = {
  /** Store multer files in object storage and record them. */
  async store(files) {
    if (!files?.length) throw badRequest('No files uploaded');
    return Promise.all(
      files.map(async (file) => {
        const name = decodeName(file.originalname);
        const key = `${crypto.randomUUID()}${path.extname(name)}`;
        await storage.putObject(key, file.buffer, file.size, { 'Content-Type': file.mimetype });
        return uploadRepository.create({ original_name: name, minio_key: key, file_type: file.mimetype, file_size: file.size });
      }),
    );
  },

  /** Uploaded file records for `ids`, in the order requested. */
  async findMany(ids) {
    const rows = await uploadRepository.findByIds(ids);
    if (!rows.length) throw notFound('Uploaded files');
    const byId = new Map(rows.map((r) => [r.id, r]));
    return ids.map((id) => byId.get(id)).filter(Boolean);
  },

  readContent: (file) => storage.getObject(file.minio_key),
  markProcessed: (ids) => uploadRepository.setStatus(ids, 'processed'),
  markFailed: (ids) => uploadRepository.setStatus(ids, 'error'),
  linkToDeck: (ids, deckId, db) => uploadRepository.linkToDeck(ids, deckId, db),
};

module.exports = uploadService;
