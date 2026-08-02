const bcrypt = require('bcryptjs');

/**
 * Hash a plain-text password
 * @param {string} password - Plain text password
 * @returns {Promise<string>} Hashed password
 */
const hashPassword = async (password) => {
  const salt = await bcrypt.genSalt(12);
  return await bcrypt.hash(password, salt);
};

/**
 * Compare plain password with hashed password
 * @param {string} plainPassword
 * @param {string} hashedPassword
 * @returns {Promise<boolean>}
 */
const comparePassword = async (plainPassword, hashedPassword) => {
  return await bcrypt.compare(plainPassword, hashedPassword);
};

/**
 * Validate password strength
 * Password must be at least 8 characters, contain uppercase, lowercase, number, and special character
 * @param {string} password
 * @returns {{ valid: boolean, message: string }}
 */
const validatePasswordStrength = (password) => {
  const minLength = password.length >= 8;
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasNumber = /\d/.test(password);
  const hasSpecial = /[@$!%*?&]/.test(password);

  if (!minLength) return { valid: false, message: 'Password must be at least 8 characters long' };
  if (!hasUpper) return { valid: false, message: 'Password must contain at least one uppercase letter' };
  if (!hasLower) return { valid: false, message: 'Password must contain at least one lowercase letter' };
  if (!hasNumber) return { valid: false, message: 'Password must contain at least one number' };
  if (!hasSpecial) return { valid: false, message: 'Password must contain at least one special character (@$!%*?&)' };

  return { valid: true, message: 'Password is strong' };
};

module.exports = { hashPassword, comparePassword, validatePasswordStrength };
