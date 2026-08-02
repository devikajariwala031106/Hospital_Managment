const { sendError } = require('../utils/responseHelper');

/**
 * 404 Not Found middleware
 * Catches all unmatched routes and returns a clean JSON response
 */
const notFoundMiddleware = (req, res, next) => {
  return sendError(
    res,
    404,
    `Route not found: ${req.method} ${req.originalUrl}. Please check the API documentation.`
  );
};

module.exports = notFoundMiddleware;
