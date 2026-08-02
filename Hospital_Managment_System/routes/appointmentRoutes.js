const express = require('express');
const {
  getAllAppointments,
  getMyAppointments,
  getAppointmentById,
  createAppointment,
  updateAppointment,
  cancelAppointment,
  getTodaysAppointments,
} = require('../controllers/appointmentController');
const { protect } = require('../middleware/authMiddleware');
const { adminOnly, adminOrDoctor } = require('../middleware/roleMiddleware');
const { validate } = require('../middleware/validationMiddleware');
const { createAppointmentValidator, updateAppointmentValidator } = require('../validators/appointmentValidator');

const router = express.Router();

// All routes require authentication
router.use(protect);

// Specific routes
router.get('/my', getMyAppointments);
router.get('/today', adminOrDoctor, getTodaysAppointments);

// Standard CRUD
router.route('/')
  .get(adminOnly, getAllAppointments)
  .post(createAppointmentValidator, validate, createAppointment);

router.route('/:id')
  .get(getAppointmentById)
  .put(adminOrDoctor, updateAppointmentValidator, validate, updateAppointment);

router.patch('/:id/cancel', cancelAppointment);

module.exports = router;
