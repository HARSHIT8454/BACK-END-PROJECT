const env = require('./config/env');
const { connectDB, disconnectDB } = require('./config/db');
const app = require('./app');

let server;

const startServer = async () => {
  try {
    await connectDB();
    server = app.listen(env.port, () => {
      console.log(`[Server] Campus Placement Helper API running in ${env.nodeEnv} mode on port ${env.port}`);
    });
  } catch (error) {
    console.error('[Server] Startup failed:', error.message);
    process.exit(1);
  }
};

const gracefulShutdown = async (signal) => {
  console.log(`\n[Server] ${signal} received. Shutting down gracefully...`);
  if (server) {
    server.close(async () => {
      await disconnectDB();
      console.log('[Server] HTTP server and MongoDB connection closed.');
      process.exit(0);
    });
  } else {
    await disconnectDB();
    process.exit(0);
  }
};

process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));

startServer();
