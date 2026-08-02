const { sendError } = require('../utils/responseHelper');

/**
 * Role-based access control middleware
 * @param {...string} roles - Allowed roles
 * @returns {Function} Express middleware
 */
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return sendError(res, 401, 'Authentication required. Please log in.');
    }

    if (!roles.includes(req.user.role)) {
      return sendError(
        res,
        403,
        `Access denied. Role '${req.user.role}' is not authorized to access this resource. Allowed roles: ${roles.join(', ')}`
      );
    }

    next();
  };
};

/**
 * Admin only middleware
 */
const adminOnly = authorize('admin');

/**
 * Doctor only middleware
 */
const doctorOnly = authorize('doctor');

/**
 * Patient only middleware
 */
const patientOnly = authorize('patient');

/**
 * Admin or Doctor middleware
 */
const adminOrDoctor = authorize('admin', 'doctor');

/**
 * Admin or Patient middleware
 */
const adminOrPatient = authorize('admin', 'patient');

/**
 * Any authenticated user (all roles) — useful for profile routes
 */
const anyRole = authorize('admin', 'doctor', 'patient');

module.exports = {
  authorize,
  adminOnly,
  doctorOnly,
  patientOnly,
  adminOrDoctor,
  adminOrPatient,
  anyRole,
};
