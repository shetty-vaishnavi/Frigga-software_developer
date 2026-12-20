const mongoose = require('mongoose');
const ApiError = require('../utils/ApiError');
const env = require('../config/env');

/**
 * Returns 404 for unknown API routes.
 */
function notFoundHandler(req, res, next) {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

/**
 * Centralized error handler normalizing Mongoose, JSON parse, and ApiError responses.
 */
function errorHandler(err, req, res, _next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let details = err.details || null;

  if (err instanceof mongoose.Error.ValidationError) {
    statusCode = 400;
    message = 'Validation failed';
    details = Object.values(err.errors).map((fieldErr) => ({
      field: fieldErr.path,
      message: fieldErr.message,
    }));
  } else if (err instanceof mongoose.Error.CastError) {
    statusCode = 400;
    message = `Invalid ${err.path}: ${err.value}`;
  } else if (err.type === 'entity.parse.failed') {
    statusCode = 400;
    message = 'Malformed JSON request body';
  } else if (err.code === 11000) {
    statusCode = 409;
    message = 'Duplicate resource conflict';
  }

  if (statusCode >= 500 && env.nodeEnv !== 'test') {
    console.error('[error]', err);
  }

  const payload = {
    success: false,
    error: {
      message: statusCode >= 500 && env.nodeEnv === 'production'
        ? 'Internal server error'
        : message,
      ...(details ? { details } : {}),
    },
  };

  res.status(statusCode).json(payload);
}

module.exports = { notFoundHandler, errorHandler };
