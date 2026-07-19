

import app from './app/app.js';
import { config } from './config/environment.js';
import logger from './common/logger/logger.js';
import { expireAllReservations } from './modules/cart/cart.service.js';

const PORT = config.app.port || 5000;
const server = app.listen(PORT, () => {
  logger.info(`🚀 Server running on port ${PORT} in ${config.app.env} mode`);
});

// Periodic Reservation Hold Expiry Sweeper (runs every 30 seconds)
const SWEEP_INTERVAL = 30000;
setInterval(async () => {
  try {
    const count = await expireAllReservations();
    if (count > 0) {
      logger.info(`🧹 Expiry Sweeper released ${count} expired hold reservations`);
    }
  } catch (err) {
    logger.error({ err }, 'Failed during hold reservation expiry check');
  }
}, SWEEP_INTERVAL);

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
