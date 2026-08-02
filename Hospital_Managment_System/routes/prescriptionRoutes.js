const express = require('express');
const {
  getAllPrescriptions,
  getMyPrescriptions,
  getPrescriptionById,
  createPrescription,
  updatePrescription,
} = require('../controllers/prescriptionController');
const { protect } = require('../middleware/authMiddleware');
const { adminOnly, doctorOnly } = require('../middleware/roleMiddleware');
const { validate } = require('../middleware/validationMiddleware');
const { createPrescriptionValidator } = require('../validators/appointmentValidator');

const router = express.Router();

// All routes require authentication
router.use(protect);

// Specific routes
router.get('/my', getMyPrescriptions);

// Standard CRUD
router.route('/')
  .get(adminOnly, getAllPrescriptions)
  .post(doctorOnly, createPrescriptionValidator, validate, createPrescription);

router.route('/:id')
  .get(getPrescriptionById)
  .put(doctorOnly, updatePrescription);

module.exports = router;
