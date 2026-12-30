
const app = require('./app');
const pool = require('./config/database');

const PORT = Number(process.env.PORT) || 3000;

const server = app.listen(PORT, '0.0.0.0', () => {
  console.log(`CloudOps Dashboard API running on port ${PORT}`);
});

let shuttingDown = false;

function shutdown(signal) {
  if (shuttingDown) {
    return;
  }

  shuttingDown = true;

  console.log(`${signal} received. Shutting down API...`);

  const forceShutdown = setTimeout(() => {
    console.error('Graceful shutdown timed out.');
    process.exit(1);
  }, 10000);

  forceShutdown.unref();

  server.close(async error => {
    if (error) {
      console.error('HTTP server shutdown error:', error);
      clearTimeout(forceShutdown);
      process.exit(1);
    }

    console.log('HTTP server closed.');

    try {
      await pool.end();
      console.log('PostgreSQL connection pool closed.');

      clearTimeout(forceShutdown);
      process.exit(0);
    } catch (poolError) {
      console.error(
        'Database pool shutdown error:',
        poolError.message
      );

      clearTimeout(forceShutdown);
      process.exit(1);
    }
  });
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
