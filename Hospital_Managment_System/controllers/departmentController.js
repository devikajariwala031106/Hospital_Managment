const Department = require('../models/Department');
const Doctor = require('../models/Doctor');
const { sendSuccess, sendError, sendPaginated } = require('../utils/responseHelper');

/**
 * @desc    Get all departments
 * @route   GET /api/departments
 * @access  Public
 */
const getAllDepartments = async (req, res, next) => {
  try {
    const { isActive, page = 1, limit = 20, search } = req.query;

    const filter = {};
    if (isActive !== undefined) filter.isActive = isActive === 'true';
    if (search) filter.name = { $regex: search, $options: 'i' };

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const total = await Department.countDocuments(filter);

    const departments = await Department.find(filter)
      .populate('head', 'user specialization')
      .populate('doctorCount')
      .skip(skip)
      .limit(parseInt(limit))
      .sort({ name: 1 });

    return sendPaginated(res, 'Departments retrieved successfully', departments, page, limit, total);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single department
 * @route   GET /api/departments/:id
 * @access  Public
 */
const getDepartmentById = async (req, res, next) => {
  try {
    const department = await Department.findById(req.params.id)
      .populate({ path: 'head', populate: { path: 'user', select: 'name email' } })
      .populate('doctorCount');

    if (!department) return sendError(res, 404, 'Department not found');

    return sendSuccess(res, 200, 'Department retrieved successfully', department);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create a new department
 * @route   POST /api/departments
 * @access  Private/Admin
 */
const createDepartment = async (req, res, next) => {
  try {
    const { name, description, icon } = req.body;

    const department = await Department.create({ name, description, icon });

    return sendSuccess(res, 201, 'Department created successfully', department);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update department
 * @route   PUT /api/departments/:id
 * @access  Private/Admin
 */
const updateDepartment = async (req, res, next) => {
  try {
    const { name, description, head, isActive, icon } = req.body;

    const department = await Department.findByIdAndUpdate(
      req.params.id,
      { name, description, head, isActive, icon },
      { new: true, runValidators: true }
    );

    if (!department) return sendError(res, 404, 'Department not found');

    return sendSuccess(res, 200, 'Department updated successfully', department);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete department
 * @route   DELETE /api/departments/:id
 * @access  Private/Admin
 */
const deleteDepartment = async (req, res, next) => {
  try {
    // Check if department has doctors
    const doctorCount = await Doctor.countDocuments({ department: req.params.id });
    if (doctorCount > 0) {
      return sendError(res, 409, `Cannot delete department. It has ${doctorCount} doctor(s) assigned to it. Please reassign or remove them first.`);
    }

    const department = await Department.findByIdAndDelete(req.params.id);
    if (!department) return sendError(res, 404, 'Department not found');

    return sendSuccess(res, 200, 'Department deleted successfully', null);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get doctors in a department
 * @route   GET /api/departments/:id/doctors
 * @access  Public
 */
const getDepartmentDoctors = async (req, res, next) => {
  try {
    const department = await Department.findById(req.params.id);
    if (!department) return sendError(res, 404, 'Department not found');

    const doctors = await Doctor.find({ department: req.params.id, isAvailable: true })
      .populate('user', 'name email phone avatar')
      .sort({ 'user.name': 1 });

    return sendSuccess(res, 200, `Doctors in ${department.name} department`, doctors);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllDepartments,
  getDepartmentById,
  createDepartment,
  updateDepartment,
  deleteDepartment,
  getDepartmentDoctors,
};
