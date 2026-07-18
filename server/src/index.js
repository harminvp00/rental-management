import app from './app/app.js';
import { config } from './config/environment.js';
import { logger } from './common/logger/logger.js';

const PORT = config.app.port || 5000;

app.listen(PORT, () => {
  logger.info(`Server running on port ${PORT} in ${config.app.env} mode`);
});
