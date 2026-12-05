const multer = require('multer');
const { HttpError } = require('../../core/errors');
const { SUPPORTED_TYPES } = require('../../infrastructure/documents');

const MAX_FILES = 10;

/** Accepts up to 10 supported documents/images (100MB each) in the `files` field, kept in memory. */
const uploadFiles = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 100 * 1024 * 1024, files: MAX_FILES },
  fileFilter: (req, file, cb) =>
    SUPPORTED_TYPES.has(file.mimetype)
      ? cb(null, true)
      : cb(new HttpError(415, `File type "${file.mimetype}" is not supported. Allowed: JPG, PNG, PDF, DOC, DOCX, XLS, XLSX, TXT, RTF`)),
}).array('files', MAX_FILES);

module.exports = { uploadFiles };
