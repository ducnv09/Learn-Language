require('dotenv').config({ quiet: true });
const { z } = require('zod');

// Validate environment once at startup so misconfiguration fails fast with a clear message.
const schema = z.object({
  PORT: z.coerce.number().int().positive().default(3001),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  GEMINI_API_KEY: z.string().default(''),
  GEMINI_MODEL: z.string().default('gemini-2.5-flash'),
  /** Shared password for the whole API. Empty = no password (local development). */
  APP_PASSWORD: z.string().default(''),
  /** Comma-separated origins allowed to call the API from a browser. Empty = any origin. */
  CORS_ORIGIN: z.string().default(''),
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  console.error('❌ Invalid environment:\n' + z.prettifyError(parsed.error));
  process.exit(1);
}

const env = parsed.data;

module.exports = {
  port: env.PORT,
  databaseUrl: env.DATABASE_URL,
  gemini: { apiKey: env.GEMINI_API_KEY, model: env.GEMINI_MODEL },
  appPassword: env.APP_PASSWORD,
  corsOrigins: env.CORS_ORIGIN.split(',').map((o) => o.trim()).filter(Boolean),
};
