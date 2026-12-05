const crypto = require('crypto');
const { appPassword } = require('../../config/env');
const { HttpError } = require('../errors');

const expected = crypto.createHash('sha256').update(appPassword).digest();

/**
 * Single shared password for a personal deployment: the client sends `Authorization: Bearer <password>`.
 * Does nothing when APP_PASSWORD is not set (local development).
 */
function requirePassword(req, res, next) {
  if (!appPassword) return next();
  const given = (req.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
  const ok = crypto.timingSafeEqual(crypto.createHash('sha256').update(given).digest(), expected);
  next(ok ? undefined : new HttpError(401, 'Password required'));
}

module.exports = { requirePassword };
