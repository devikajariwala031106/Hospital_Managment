const express = require('express');
const {
  getAllReports,
  getMyReports,
  getReportById,
  createReport,
  updateReport,
  deleteReport,
} = require('../controllers/reportController');
const { protect } = require('../middleware/authMiddleware');
const { adminOnly, adminOrDoctor } = require('../middleware/roleMiddleware');
const { uploadReportFiles } = require('../middleware/uploadMiddleware');

const router = express.Router();

// All routes require authentication
router.use(protect);

// Specific routes
router.get('/my', getMyReports);

// Standard CRUD
router.route('/')
  .get(adminOnly, getAllReports)
  .post(adminOrDoctor, uploadReportFiles, createReport);

router.route('/:id')
  .get(getReportById)
  .put(adminOrDoctor, updateReport)
  .delete(deleteReport);

module.exports = router;
