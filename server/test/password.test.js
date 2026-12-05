// With APP_PASSWORD set, every API route except /health needs `Authorization: Bearer <password>`.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');

process.env.DATABASE_URL ||= 'postgresql://unused@localhost:1/unused';
process.env.APP_PASSWORD = 'correct horse';
const app = require('../src/app');

let server;
let base;
before(async () => {
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  base = `http://localhost:${server.address().port}/api`;
});
after(() => server.close());

test('health stays public', async () => {
  assert.equal((await fetch(`${base}/health`)).status, 200);
});

test('missing or wrong password is rejected', async () => {
  assert.equal((await fetch(`${base}/decks/abc`)).status, 401);
  assert.equal((await fetch(`${base}/decks/abc`, { headers: { Authorization: 'Bearer nope' } })).status, 401);
});

test('correct password reaches the route', async () => {
  // A malformed id proves the request got past the password check to validation, without needing a DB.
  const res = await fetch(`${base}/decks/abc`, { headers: { Authorization: 'Bearer correct horse' } });
  assert.equal(res.status, 400);
});
