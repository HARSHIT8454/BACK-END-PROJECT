const { validationResult } = require('express-validator');
const ApiError = require('../utils/ApiError');
const { safeDeleteFile } = require('../utils/fileHelper');

const validate = (req, _res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    // Clean up any uploaded file if request body validation fails
    if (req.file && req.file.path) {
      safeDeleteFile(req.file.path);
    }

    const formatted = errors.array().map((err) => ({
      field: err.path || err.param,
      message: err.msg
    }));
    return next(new ApiError(400, 'Validation failed', formatted));
  }
  return next();
};

module.exports = validate;
