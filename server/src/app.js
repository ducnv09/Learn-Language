const express = require('express');
const cors = require('cors');
const compression = require('compression');
const { corsOrigins } = require('./config/env');
const routes = require('./routes');
const { requestLogger } = require('./core/logger');
const { requirePassword } = require('./core/middleware/require-password');
const { errorHandler, notFoundHandler } = require('./core/middleware/error-handler');

// Express 5 forwards rejected promises from async handlers to the error handler,
// so controllers and services just `throw` (HttpError for 4xx).
const app = express();

app.use(requestLogger);
app.use(compression());
app.use(cors({ ...(corsOrigins.length && { origin: corsOrigins }), exposedHeaders: ['X-Request-Id'] }));
app.use(express.json({ limit: '5mb' }));

// Health stays public so the host can check the service is up.
app.get('/api/health', (req, res) => res.json({ status: 'ok', timestamp: new Date().toISOString() }));
app.use('/api', requirePassword, routes);
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
