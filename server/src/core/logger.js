const crypto = require('crypto');
const { AsyncLocalStorage } = require('async_hooks');

// Carries the current request's id through every async call it makes, so any log line
// written while handling a request can be found by that id (shown to the user on errors).
const context = new AsyncLocalStorage();

const mb = (bytes) => `${Math.round(bytes / 1048576)}MB`;
const memory = () => {
  const m = process.memoryUsage();
  return `rss=${mb(m.rss)} heap=${mb(m.heapUsed)}`;
};

/** `log('message', { key: value })` → `[req 1a2b3c4d] message key=value`. */
function log(message, fields = {}) {
  const id = context.getStore()?.id;
  const extra = Object.entries(fields)
    .map(([k, v]) => `${k}=${typeof v === 'string' && /\s/.test(v) ? JSON.stringify(v) : v}`)
    .join(' ');
  console.log(`${id ? `[req ${id}] ` : ''}${message}${extra ? ` ${extra}` : ''}`);
}

const currentRequestId = () => context.getStore()?.id;

/** Express middleware: assign an id, expose it as X-Request-Id, log each request when it ends. */
function requestLogger(req, res, next) {
  const id = crypto.randomBytes(4).toString('hex');
  const started = Date.now();
  req.requestId = id;
  res.setHeader('X-Request-Id', id);
  res.on('finish', () =>
    context.run({ id }, () => log(`${req.method} ${req.originalUrl} → ${res.statusCode}`, { ms: Date.now() - started, mem: memory() })),
  );
  context.run({ id }, next);
}

/**
 * Re-enter the request's log context. Needed after middleware that resumes in stream callbacks
 * (multer), where Node loses the async context and log lines would have no request id.
 */
const restoreRequestContext = (req, res, next) => context.run({ id: req.requestId }, next);

module.exports = { log, memory, requestLogger, restoreRequestContext, currentRequestId };
