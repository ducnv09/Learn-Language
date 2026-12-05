const { badRequest, notFound } = require('../../core/errors');
const uploadRepository = require('./upload.repository');

// busboy decodes multipart filenames as latin1; restore UTF-8 (Vietnamese names) unless already decoded.
const isAlreadyUnicode = (name) => [...name].some((ch) => ch.charCodeAt(0) > 0xff);
const decodeName = (name) => (isAlreadyUnicode(name) ? name : Buffer.from(name, 'latin1').toString('utf8'));

const uploadService = {
  /** Keep multer files in the database until generation reads them. */
  async store(files) {
    if (!files?.length) throw badRequest('No files uploaded');
    return Promise.all(
      files.map((file) =>
        uploadRepository.create({
          original_name: decodeName(file.originalname),
          file_type: file.mimetype,
          file_size: file.size,
          content: file.buffer,
        }),
      ),
    );
  },

  /** Uploaded file records for `ids`, in the order requested. */
  async findMany(ids) {
    const rows = await uploadRepository.findByIds(ids);
    if (!rows.length) throw notFound('Uploaded files');
    const byId = new Map(rows.map((r) => [r.id, r]));
    return ids.map((id) => byId.get(id)).filter(Boolean);
  },

  async readContent(file) {
    const content = await uploadRepository.readContent(file.id);
    if (!content) throw badRequest(`"${file.original_name}" was already processed; upload it again`);
    return content;
  },

  async markProcessed(ids) {
    await Promise.all([uploadRepository.setStatus(ids, 'processed'), uploadRepository.clearContent(ids)]);
  },

  markFailed: (ids) => uploadRepository.setStatus(ids, 'error'),
  linkToDeck: (ids, deckId, db) => uploadRepository.linkToDeck(ids, deckId, db),
};

module.exports = uploadService;
