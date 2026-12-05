// Loaded before every test file (see the "test" script in package.json).
// CI has no server/.env, and src/config/env.js exits when DATABASE_URL is missing, so give tests
// a placeholder. No test opens a database connection: requests are rejected before any query.
process.env.DATABASE_URL ||= 'postgresql://unused@localhost:1/unused';
