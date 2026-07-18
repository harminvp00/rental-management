import { AppError } from '../errors/AppError.js';
import { sendError } from '../utils/response.js';
import logger from '../logger/logger.js';

export const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal Server Error';
  let errors = err.errors || null;

  // Log all non-operational or 500 errors
  if (!err.isOperational || statusCode === 500) {
    logger.error({ err, reqId: req.id, url: req.originalUrl }, 'Unhandled Error Encountered');
    if (process.env.NODE_ENV === 'production') {
      message = 'An unexpected internal error occurred';
      errors = null;
    }
  } else {
    logger.warn({ statusCode, message, errors, reqId: req.id }, 'Operational Error Handled');
  }

  return sendError(res, statusCode, message, errors);
};
