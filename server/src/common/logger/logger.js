import pino from 'pino';
import { config } from '../../config/environment.js';

export const logger = pino({
  level: config.app.env === 'development' ? 'debug' : 'info',
  redact: {
    paths: ['password', 'passwordHash', 'token', 'accessToken', 'refreshToken', 'authorization', 'cookie'],
    censor: '[REDACTED]'
  },
  transport: config.app.env === 'development' ? {
    target: 'pino-pretty',
    options: {
      colorize: true,
      translateTime: 'SYS:yyyy-mm-dd HH:MM:ss',
      ignore: 'pid,hostname'
    }
  } : undefined
});

export default logger;
