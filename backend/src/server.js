const env = require('./config/env');
const { connectDB, disconnectDB } = require('./config/db');
const createApp = require('./app');
const { seedIncidents } = require('../scripts/seed');

async function startServer() {
  await connectDB();

  if (env.useInMemoryDb && env.seedOnMemory) {
    await seedIncidents({ clearExisting: true });
    console.log('[seed] Loaded sample incidents into in-memory database');
  }

  const app = createApp();
  const server = app.listen(env.port, () => {
    console.log(`[server] CloudPulse API listening on http://localhost:${env.port}`);
  });

  const shutdown = async (signal) => {
    console.log(`\n[server] Received ${signal}. Shutting down gracefully...`);
    server.close(async () => {
      await disconnectDB();
      console.log('[server] Shutdown complete.');
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

startServer().catch((err) => {
  console.error('[server] Failed to start:', err.message);
  process.exit(1);
});
