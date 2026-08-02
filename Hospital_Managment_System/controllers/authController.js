const User = require('../models/User');
const Doctor = require('../models/Doctor');
const Patient = require('../models/Patient');
const { generateToken } = require('../config/jwt');
const { sendSuccess, sendError } = require('../utils/responseHelper');
const { sendWelcomeEmail } = require('../services/emailService');

/**
 * @desc    Register a new user
 * @route   POST /api/auth/register
 * @access  Public
 */
const register = async (req, res, next) => {
  try {
    const { name, email, password, role, phone } = req.body;

    // Check if email already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return sendError(res, 409, 'An account with this email already exists. Please use a different email or log in.');
    }

    // Create user
    const user = await User.create({ name, email, password, role: role || 'patient', phone });

    // If role is doctor or patient, create profile
    if (user.role === 'patient') {
      await Patient.create({ user: user._id });
    }

    // Send welcome email (non-blocking)
    sendWelcomeEmail(user.email, user.name, user.role).catch(console.error);

    // Generate token
    const token = generateToken({ id: user._id, role: user.role });

    return sendSuccess(res, 201, 'Registration successful! Welcome to the Hospital Management System.', {
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        isActive: user.isActive,
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Login user
 * @route   POST /api/auth/login
 * @access  Public
 */
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // Find user and include password field
    const user = await User.findOne({ email }).select('+password');

    if (!user) {
      return sendError(res, 401, 'Invalid email or password. Please try again.');
    }

    if (!user.isActive) {
      return sendError(res, 403, 'Your account has been deactivated. Please contact the administrator.');
    }

    // Compare password
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return sendError(res, 401, 'Invalid email or password. Please try again.');
    }

    // Update last login
    user.lastLogin = new Date();
    await user.save({ validateBeforeSave: false });

    // Generate token
    const token = generateToken({ id: user._id, role: user.role });

    return sendSuccess(res, 200, 'Login successful! Welcome back.', {
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        avatar: user.avatar,
        isActive: user.isActive,
        lastLogin: user.lastLogin,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get current logged-in user profile
 * @route   GET /api/auth/me
 * @access  Private
 */
const getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);

    let profile = null;

    if (user.role === 'doctor') {
      profile = await Doctor.findOne({ user: user._id })
        .populate('department', 'name description')
        .lean();
    } else if (user.role === 'patient') {
      profile = await Patient.findOne({ user: user._id }).lean();
    }

    return sendSuccess(res, 200, 'Profile retrieved successfully', {
      user,
      profile,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update current user profile
 * @route   PUT /api/auth/me
 * @access  Private
 */
const updateMe = async (req, res, next) => {
  try {
    const { name, phone, avatar } = req.body;

    // Prevent updating password through this route
    if (req.body.password) {
      return sendError(res, 400, 'Use /api/auth/change-password to update your password.');
    }

    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      { name, phone, avatar },
      { new: true, runValidators: true }
    );

    return sendSuccess(res, 200, 'Profile updated successfully', updatedUser);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Change password
 * @route   PUT /api/auth/change-password
 * @access  Private
 */
const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    const user = await User.findById(req.user._id).select('+password');

    // Verify current password
    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      return sendError(res, 401, 'Current password is incorrect.');
    }

    if (currentPassword === newPassword) {
      return sendError(res, 400, 'New password must be different from the current password.');
    }

    user.password = newPassword;
    await user.save();

    // Generate new token
    const token = generateToken({ id: user._id, role: user.role });

    return sendSuccess(res, 200, 'Password changed successfully. Please use your new password to log in.', { token });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all users (admin only)
 * @route   GET /api/auth/users
 * @access  Private/Admin
 */
const getAllUsers = async (req, res, next) => {
  try {
    const { role, isActive, page = 1, limit = 10, search } = req.query;

    const filter = {};
    if (role) filter.role = role;
    if (isActive !== undefined) filter.isActive = isActive === 'true';
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
      ];
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const total = await User.countDocuments(filter);
    const users = await User.find(filter).skip(skip).limit(parseInt(limit)).sort({ createdAt: -1 });

    return sendSuccess(res, 200, 'Users retrieved successfully', users, {
      pagination: { total, page: parseInt(page), limit: parseInt(limit), pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Toggle user active status (admin only)
 * @route   PATCH /api/auth/users/:id/toggle-status
 * @access  Private/Admin
 */
const toggleUserStatus = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return sendError(res, 404, 'User not found');

    if (user._id.toString() === req.user._id.toString()) {
      return sendError(res, 400, 'You cannot deactivate your own account');
    }

    user.isActive = !user.isActive;
    await user.save({ validateBeforeSave: false });

    return sendSuccess(
      res,
      200,
      `User account ${user.isActive ? 'activated' : 'deactivated'} successfully`,
      { _id: user._id, name: user.name, isActive: user.isActive }
    );
  } catch (error) {
    next(error);
  }
};

module.exports = { register, login, getMe, updateMe, changePassword, getAllUsers, toggleUserStatus };
