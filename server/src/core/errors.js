/** Error with an HTTP status; the error handler sends `{ error: message }` to the client. */
class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

const badRequest = (message, details) => new HttpError(400, message, details);
const notFound = (what = 'Resource') => new HttpError(404, `${what} not found`);

/** Return `value`, or throw 404 when a lookup came back empty. */
function orNotFound(value, what) {
  if (!value) throw notFound(what);
  return value;
}

module.exports = { HttpError, badRequest, notFound, orNotFound };
