const express = require('express');
const {
  getAllDoctors,
  getDoctorById,
  createDoctor,
  updateDoctor,
  deleteDoctor,
  getDoctorSchedule,
} = require('../controllers/doctorController');
const { protect } = require('../middleware/authMiddleware');
const { adminOnly, adminOrDoctor } = require('../middleware/roleMiddleware');
const { uploadDoctorPhoto } = require('../middleware/uploadMiddleware');
const { validate } = require('../middleware/validationMiddleware');
const { createDoctorValidator } = require('../validators/appointmentValidator');

const router = express.Router();

// Public routes
router.get('/', getAllDoctors);
router.get('/:id', getDoctorById);
router.get('/:id/schedule', getDoctorSchedule);

// Protected routes
router.use(protect);

// Doctor and Admin can update profile
router.put('/:id', adminOrDoctor, uploadDoctorPhoto, updateDoctor);

// Admin only routes
router.use(adminOnly);
router.post('/', uploadDoctorPhoto, createDoctorValidator, validate, createDoctor);
router.delete('/:id', deleteDoctor);

module.exports = router;
