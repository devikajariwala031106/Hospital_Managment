const { validationResult } = require('express-validator');
const { sendError } = require('../utils/responseHelper');

/**
 * Validation result middleware
 * Runs after express-validator chains and returns errors if any
 */
const validate = (req, res, next) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    const formattedErrors = errors.array().map((err) => ({
      field: err.path || err.param,
      message: err.msg,
      value: err.value,
    }));

    return sendError(res, 422, 'Validation failed. Please check the provided data.', formattedErrors);
  }

  next();
};

module.exports = { validate };
