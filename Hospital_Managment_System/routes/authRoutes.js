const express = require('express');
const {
  register,
  login,
  getMe,
  updateMe,
  changePassword,
  getAllUsers,
  toggleUserStatus,
} = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');
const { adminOnly } = require('../middleware/roleMiddleware');
const { validate } = require('../middleware/validationMiddleware');
const { registerValidator, loginValidator, changePasswordValidator } = require('../validators/authValidator');

const router = express.Router();

// Public routes
router.post('/register', registerValidator, validate, register);
router.post('/login', loginValidator, validate, login);

// Private routes (Authenticated users)
router.use(protect);

router.route('/me')
  .get(getMe)
  .put(updateMe);

router.put('/change-password', changePasswordValidator, validate, changePassword);

// Admin only routes
router.use(adminOnly);
router.get('/users', getAllUsers);
router.patch('/users/:id/toggle-status', toggleUserStatus);

module.exports = router;
