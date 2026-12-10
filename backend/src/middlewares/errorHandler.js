const multer = require('multer');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');
const { safeDeleteFile } = require('../utils/fileHelper');

const notFoundHandler = (req, _res, next) => {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
};

const errorHandler = (err, req, res, _next) => {
  // Remove uploaded file if an error occurred after Multer processed it
  if (req.file && req.file.path) {
    safeDeleteFile(req.file.path);
  }

  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let details = err.details || null;

  if (err instanceof multer.MulterError) {
    statusCode = 400;
    if (err.code === 'LIMIT_FILE_SIZE') {
      const maxMb = Math.round(env.maxFileSizeBytes / (1024 * 1024));
      message = `Uploaded file exceeds maximum allowed size of ${maxMb}MB.`;
    } else {
      message = `File upload error: ${err.message}`;
    }
  } else if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid identifier format for field '${err.path}'.`;
  } else if (err.name === 'ValidationError') {
    statusCode = 400;
    message = 'Database validation failed';
    details = Object.values(err.errors).map((valErr) => ({
      field: valErr.path,
      message: valErr.message
    }));
  } else if (err.code === 11000) {
    statusCode = 409;
    const dupFields = Object.keys(err.keyPattern || {});
    message = dupFields.length
      ? `Duplicate value exists for: ${dupFields.join(', ')}`
      : 'Duplicate record already exists';
  } else if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Invalid authentication token.';
  } else if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Authentication token has expired. Please log in again.';
  }

  if (env.nodeEnv === 'development' && statusCode >= 500) {
    console.error('[Error]', err);
  }

  const responsePayload = {
    success: false,
    message,
    ...(details ? { details } : {}),
    ...(env.nodeEnv === 'development' && statusCode >= 500 ? { stack: err.stack } : {})
  };

  res.status(statusCode).json(responsePayload);
};

module.exports = { notFoundHandler, errorHandler };
