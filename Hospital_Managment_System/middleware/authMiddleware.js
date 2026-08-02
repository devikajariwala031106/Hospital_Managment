const { verifyToken } = require('../config/jwt');
const User = require('../models/User');
const { sendError } = require('../utils/responseHelper');

/**
 * Protect routes — verify JWT token and attach user to request
 */
const protect = async (req, res, next) => {
  try {
    let token;

    // Extract token from Authorization header or cookie
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    } else if (req.cookies && req.cookies.token) {
      token = req.cookies.token;
    }

    if (!token) {
      return sendError(res, 401, 'Access denied. No token provided. Please log in.');
    }

    // Verify token
    const decoded = verifyToken(token);

    // Find user by ID from token payload
    const user = await User.findById(decoded.id).select('+password');

    if (!user) {
      return sendError(res, 401, 'The user belonging to this token no longer exists.');
    }

    if (!user.isActive) {
      return sendError(res, 403, 'Your account has been deactivated. Please contact the administrator.');
    }

    // Check if password was changed after token was issued
    if (user.changedPasswordAfter(decoded.iat)) {
      return sendError(res, 401, 'Password was changed recently. Please log in again.');
    }

    // Attach user to request
    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return sendError(res, 401, 'Invalid token. Please log in again.');
    }
    if (error.name === 'TokenExpiredError') {
      return sendError(res, 401, 'Token has expired. Please log in again.');
    }
    return sendError(res, 500, 'Authentication error', error.message);
  }
};

module.exports = { protect };
