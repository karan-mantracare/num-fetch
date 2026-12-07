require('./config/env');
const { createApp } = require('./app');
const { getPool, closePool } = require('./db/pool');
const { getPepper } = require('./services/apiKeys');

function startServer() {
  // Validate required secrets and database configuration on startup.
  getPepper();
  getPool();

  const port = Number(process.env.PORT) || 3000;
  const app = createApp();
  const server = app.listen(port, () => {
    console.log(`Server listening on port ${port}`);
  });

  const shutdown = () => {
    server.close(async () => {
      await closePool();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);

  return server;
}

if (require.main === module) {
  startServer();
}

module.exports = { startServer };
