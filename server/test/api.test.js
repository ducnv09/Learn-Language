// Request validation and routing checks. These never reach the database:
// every request below is rejected before a repository is called.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');

process.env.DATABASE_URL ||= 'postgresql://unused@localhost:1/unused';
const app = require('../src/app');

let server;
let base;
before(async () => {
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  base = `http://localhost:${server.address().port}/api`;
});
after(() => server.close());

const send = async (method, path, body) => {
  const res = await fetch(base + path, {
    method,
    headers: body === undefined ? {} : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body),
  });
  return { status: res.status, body: await res.json() };
};

test('health check', async () => {
  const res = await send('GET', '/health');
  assert.equal(res.status, 200);
  assert.equal(res.body.status, 'ok');
});

test('unknown route returns 404 JSON', async () => {
  assert.deepEqual(await send('GET', '/nope'), { status: 404, body: { error: 'Not found' } });
});

test('non-numeric id is rejected', async () => {
  const res = await send('GET', '/decks/abc');
  assert.equal(res.status, 400);
  assert.match(res.body.error, /^id:/);
});

test('deck name is required', async () => {
  const res = await send('POST', '/decks', { name: '   ' });
  assert.equal(res.status, 400);
  assert.match(res.body.error, /Name is required/);
});

test('flashcard needs a word and a deck', async () => {
  assert.equal((await send('POST', '/flashcards', { deck_id: 1 })).status, 400);
  assert.equal((await send('POST', '/flashcards', { word: 'hi' })).status, 400);
});

test('bulk delete needs a non-empty id list', async () => {
  assert.equal((await send('POST', '/decks/bulk-delete', { ids: [] })).status, 400);
  assert.equal((await send('POST', '/flashcards/bulk-delete', {})).status, 400);
});

test('quiz question correct answers must point at an option', async () => {
  const res = await send('PUT', '/quizzes/1/questions', {
    questions: [{ question_text: 'Q', options: ['a', 'b'], correct_answers: [5] }],
  });
  assert.equal(res.status, 400);
  assert.match(res.body.error, /out of range/);
});

test('generation needs file ids', async () => {
  assert.equal((await send('POST', '/process', { file_ids: [] })).status, 400);
  assert.equal((await send('POST', '/quizzes/process', {})).status, 400);
});

test('malformed JSON is a 400, not a 500', async () => {
  const res = await send('POST', '/decks', '{bad json');
  assert.equal(res.status, 400);
});
