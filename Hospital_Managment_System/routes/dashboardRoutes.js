const express = require('express');
const {
  getAdminDashboard,
  getDoctorDashboard,
  getPatientDashboard,
} = require('../controllers/dashboardController');
const { protect } = require('../middleware/authMiddleware');
const { adminOnly, doctorOnly, patientOnly } = require('../middleware/roleMiddleware');

const router = express.Router();

// All routes require authentication
router.use(protect);

router.get('/admin', adminOnly, getAdminDashboard);
router.get('/doctor', doctorOnly, getDoctorDashboard);
router.get('/patient', patientOnly, getPatientDashboard);

module.exports = router;
