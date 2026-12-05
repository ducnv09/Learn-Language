const { HttpError } = require('../errors');

const notFoundHandler = (req, res) => res.status(404).json({ error: 'Not found' });

// eslint-disable-next-line no-unused-vars -- Express identifies error handlers by their 4 arguments
function errorHandler(err, req, res, next) {
  if (err.code === 'LIMIT_FILE_SIZE') err = new HttpError(413, 'File too large. Maximum size is 200MB per file.');
  if (err.type === 'entity.parse.failed') err = new HttpError(400, 'Malformed JSON body');

  const status = err.status || 500;
  if (status >= 500) console.error(`❌ ${req.method} ${req.originalUrl}:`, err);

  res.status(status).json({
    error: err instanceof HttpError ? err.message : 'Internal server error',
    ...(err.details && { details: err.details }),
  });
}

module.exports = { errorHandler, notFoundHandler };
