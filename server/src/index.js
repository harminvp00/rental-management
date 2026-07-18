import app from './app/app.js';
import { config } from './config/environment.js';
import logger from './common/logger/logger.js';

const PORT = config.app.port || 5000;

const server = app.listen(PORT, () => {
  logger.info(`🚀 Server running on port ${PORT} in ${config.app.env} mode`);
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (err) => {
  logger.error({ err }, 'Unhandled Promise Rejection! Shutting down server...');
  server.close(() => {
    process.exit(1);
  });
});

// Handle uncaught exceptions
process.on('uncaughtException', (err) => {
  logger.error({ err }, 'Uncaught Exception! Shutting down server...');
  process.exit(1);
});
