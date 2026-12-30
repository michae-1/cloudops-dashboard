const express = require('express');

const healthRoutes = require('./routes/health');
const databaseRoutes = require('./routes/database');
const resourceRoutes = require('./routes/resources');

const app = express();

app.use(express.json({ limit: '100kb' }));

app.use('/health', healthRoutes);
app.use('/health/database', databaseRoutes);
app.use('/resources', resourceRoutes);

// Handle unknown routes
app.use((req, res) => {
  res.status(404).json({
    status: 'error',
    message: 'Endpoint not found'
  });
});

// Centralized error handler
app.use((error, req, res, next) => {
  console.error('API error:', error.message);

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
