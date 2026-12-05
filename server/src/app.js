const express = require('express');
const cors = require('cors');
const compression = require('compression');
const routes = require('./routes');
const { errorHandler, notFoundHandler } = require('./core/middleware/error-handler');

// Express 5 forwards rejected promises from async handlers to the error handler,
// so controllers and services just `throw` (HttpError for 4xx).
const app = express();

app.use(compression());
app.use(cors());
app.use(express.json({ limit: '5mb' }));

app.use('/api', routes);
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
