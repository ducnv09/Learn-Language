const { z } = require('zod');

const name = z.string().trim().min(1, 'Name is required').max(255);
const description = z.string().trim().max(5000).nullish();

const createDeck = z.object({ name, description });
const updateDeck = z.object({ name: name.optional(), description });

module.exports = { createDeck, updateDeck };
