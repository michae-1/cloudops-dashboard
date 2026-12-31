const express = require('express');
const { randomUUID } = require('node:crypto');

const healthRoutes = require('./routes/health');
const databaseRoutes = require('./routes/database');
const resourceRoutes = require('./routes/resources');
const metricsRoutes = require('./routes/metrics');
const { recordRequest } = require('./services/metrics');

const app = express();

// Disable Express technology identification.
app.disable('x-powered-by');

app.use((req, res, next) => {
  req.requestId = randomUUID();
  const requestPath = req.originalUrl.split('?')[0];
  const startTime = Date.now();

  res.setHeader('X-Request-ID', req.requestId);

  res.on('finish', () => {
    const durationMs = Date.now() - startTime;

    recordRequest(res.statusCode, durationMs);

    console.log(JSON.stringify({
      timestamp: new Date().toISOString(),
      level: 'info',
      event: 'http_request',
      requestId: req.requestId,
      method: req.method,
      path: requestPath,
      statusCode: res.statusCode,
      durationMs
    }));
  });

  next();
});

app.use(express.json({ limit: '100kb' }));

app.use('/health', healthRoutes);
app.use('/health/database', databaseRoutes);
app.use('/resources', resourceRoutes);
app.use('/metrics', metricsRoutes);

app.use((req, res) => {
  res.status(404).json({
    status: 'error',
    message: 'Endpoint not found'
  });
});

app.use((error, req, res, next) => {
  console.error(JSON.stringify({
    timestamp: new Date().toISOString(),
    level: 'error',
    event: 'api_error',
    requestId: req.requestId,
    method: req.method,
    path: req.originalUrl.split('?')[0],
    error: error.message
  }));

  if (res.headersSent) {
    return next(error);
  }

  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({
      error: 'Invalid JSON request body'
    });
  }

  if (error.type === 'entity.too.large') {
    return res.status(413).json({
      error: 'Request body exceeds the allowed size'
    });
  }

  res.status(500).json({
    status: 'error',
    message: 'Internal server error'
  });
});

module.exports = app;
