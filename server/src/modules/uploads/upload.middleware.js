const os = require('os');
const multer = require('multer');
const { HttpError } = require('../../core/errors');
const { SUPPORTED_TYPES } = require('../../infrastructure/documents');

const MAX_FILES = 10;
const MAX_FILE_MB = 200;

/**
 * Accepts up to 10 supported documents/images (200MB each) in the `files` field.
 * Files are written to a temp folder, not kept in RAM; the upload service deletes them.
 */
const uploadFiles = multer({
  storage: multer.diskStorage({ destination: os.tmpdir() }),
  limits: { fileSize: MAX_FILE_MB * 1024 * 1024, files: MAX_FILES },
  fileFilter: (req, file, cb) =>
    SUPPORTED_TYPES.has(file.mimetype)
      ? cb(null, true)
      : cb(new HttpError(415, `File type "${file.mimetype}" is not supported. Allowed: JPG, PNG, PDF, DOC, DOCX, XLS, XLSX, TXT, RTF`)),
}).array('files', MAX_FILES);

module.exports = { uploadFiles, MAX_FILE_MB };
