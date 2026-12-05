const config = require('./config/env');
const app = require('./app');
const { migrate } = require('./core/db');

app.listen(config.port, async () => {
  console.log(`🚀 Server running on port ${config.port}${config.appPassword ? ' (password protected)' : ''}`);
  try {
    await migrate();
    console.log('✅ Database schema ready');
  } catch (err) {
    // Connection errors (e.g. ECONNREFUSED) can arrive with an empty message.
    console.error('❌ Database migration failed:', err.message || err.code || err);
  }
});
