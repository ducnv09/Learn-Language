const { z } = require('zod');
const { badRequest } = require('../errors');

/**
 * Validate and coerce request parts with zod schemas.
 * Parsed values replace the originals, so controllers read clean data from `req.valid`.
 *
 *   router.put('/:id', validate({ params: idParams, body: updateDeck }), controller.update)
 */
const validate = (schemas) => (req, res, next) => {
  req.valid = {};
  for (const part of ['params', 'query', 'body']) {
    if (!schemas[part]) continue;
    const result = schemas[part].safeParse(req[part] ?? {});
    if (!result.success) {
      const issue = result.error.issues[0];
      const where = issue.path.length ? `${issue.path.join('.')}: ` : '';
      return next(badRequest(`${where}${issue.message}`, z.flattenError(result.error)));
    }
    req.valid[part] = result.data;
  }
  next();
};

/** Shared schemas */
const id = z.coerce.number().int().positive();
const idParams = z.object({ id });
const idList = z.object({ ids: z.array(id).min(1, 'ids must not be empty') });

module.exports = { validate, id, idParams, idList };
