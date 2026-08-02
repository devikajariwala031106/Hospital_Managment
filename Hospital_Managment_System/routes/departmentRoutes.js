const express = require('express');
const {
  getAllDepartments,
  getDepartmentById,
  createDepartment,
  updateDepartment,
  deleteDepartment,
  getDepartmentDoctors,
} = require('../controllers/departmentController');
const { protect } = require('../middleware/authMiddleware');
const { adminOnly } = require('../middleware/roleMiddleware');
const { validate } = require('../middleware/validationMiddleware');
const { createDepartmentValidator } = require('../validators/appointmentValidator');

const router = express.Router();

// Public routes
router.get('/', getAllDepartments);
router.get('/:id', getDepartmentById);
router.get('/:id/doctors', getDepartmentDoctors);

// Admin only routes
router.use(protect, adminOnly);

router.post('/', createDepartmentValidator, validate, createDepartment);
router.route('/:id')
  .put(createDepartmentValidator, validate, updateDepartment)
  .delete(deleteDepartment);

module.exports = router;
