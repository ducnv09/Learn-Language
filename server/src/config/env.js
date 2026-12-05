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
  /** Where "today" starts and ends for spaced repetition (IANA name). */
  TIME_ZONE: z
    .string()
    .default('Asia/Ho_Chi_Minh')
    .refine((tz) => {
      try {
        new Intl.DateTimeFormat('en', { timeZone: tz });
        return true;
      } catch {
        return false;
      }
    }, 'TIME_ZONE must be an IANA time zone such as Asia/Ho_Chi_Minh'),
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
  timeZone: env.TIME_ZONE,
};
