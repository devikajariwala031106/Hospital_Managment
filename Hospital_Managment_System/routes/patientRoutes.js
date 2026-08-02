const express = require('express');
const {
  getAllPatients,
  getPatientById,
  createPatient,
  updatePatient,
  deletePatient,
  getPatientHistory,
} = require('../controllers/patientController');
const { protect } = require('../middleware/authMiddleware');
const { adminOnly, adminOrDoctor, anyRole } = require('../middleware/roleMiddleware');
const { validate } = require('../middleware/validationMiddleware');
const { createPatientValidator } = require('../validators/appointmentValidator');

const router = express.Router();

// Protected routes
router.use(protect);

// Admin and Doctor can view all patients
router.get('/', adminOrDoctor, getAllPatients);

// Any role can view specific patient (with access control in controller)
router.get('/:id', anyRole, getPatientById);
router.get('/:id/history', anyRole, getPatientHistory);

// Any role can update patient profile (with access control in controller)
router.put('/:id', anyRole, updatePatient);

// Admin only routes
router.use(adminOnly);
router.post('/', createPatientValidator, validate, createPatient);
router.delete('/:id', deletePatient);

module.exports = router;
