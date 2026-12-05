const config = require('./config/env');
const app = require('./app');
const { migrate } = require('./core/db');
const { ensureBucket } = require('./infrastructure/storage');

app.listen(config.port, async () => {
  console.log(`🚀 Server running on http://localhost:${config.port}`);
  const results = await Promise.allSettled([migrate(), ensureBucket()]);
  ['Database', 'MinIO bucket'].forEach((name, i) =>
    console.log(results[i].status === 'fulfilled' ? `✅ ${name} ready` : `❌ ${name}: ${results[i].reason.message}`),
  );
});
