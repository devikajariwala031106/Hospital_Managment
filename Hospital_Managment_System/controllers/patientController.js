const User = require('../models/User');
const Patient = require('../models/Patient');
const Appointment = require('../models/Appointment');
const { sendSuccess, sendError, sendPaginated } = require('../utils/responseHelper');

/**
 * @desc    Get all patients
 * @route   GET /api/patients
 * @access  Private/Admin or Doctor
 */
const getAllPatients = async (req, res, next) => {
  try {
    const { bloodGroup, gender, page = 1, limit = 10, search } = req.query;

    const filter = {};
    if (bloodGroup) filter.bloodGroup = bloodGroup;
    if (gender) filter.gender = gender;

    if (search) {
      const users = await User.find({
        name: { $regex: search, $options: 'i' },
        role: 'patient',
      }).select('_id');
      filter.user = { $in: users.map((u) => u._id) };
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const total = await Patient.countDocuments(filter);
    const patients = await Patient.find(filter)
      .populate('user', 'name email phone avatar isActive')
      .populate('appointmentCount')
      .skip(skip)
      .limit(parseInt(limit))
      .sort({ createdAt: -1 });

    return sendPaginated(res, 'Patients retrieved successfully', patients, page, limit, total);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single patient
 * @route   GET /api/patients/:id
 * @access  Private/Admin, Doctor, or Patient (own)
 */
const getPatientById = async (req, res, next) => {
  try {
    const patient = await Patient.findById(req.params.id).populate('user', 'name email phone avatar');

    if (!patient) return sendError(res, 404, 'Patient not found');

    // Patients can only view their own profile
    if (req.user.role === 'patient' && patient.user._id.toString() !== req.user._id.toString()) {
      return sendError(res, 403, 'Access denied. You can only view your own profile.');
    }

    return sendSuccess(res, 200, 'Patient retrieved successfully', patient);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create new patient (admin creates patient account)
 * @route   POST /api/patients
 * @access  Private/Admin
 */
const createPatient = async (req, res, next) => {
  try {
    const {
      name, email, password, phone,
      dateOfBirth, gender, bloodGroup,
      address, emergencyContact, allergies,
      chronicConditions, insurance, height, weight,
    } = req.body;

    const existingUser = await User.findOne({ email });
    if (existingUser) return sendError(res, 409, 'A user with this email already exists.');

    const user = await User.create({ name, email, password, role: 'patient', phone });

    const patient = await Patient.create({
      user: user._id,
      dateOfBirth, gender, bloodGroup,
      address, emergencyContact, allergies: allergies || [],
      chronicConditions: chronicConditions || [],
      insurance, height, weight,
    });

    const populated = await Patient.findById(patient._id).populate('user', 'name email phone');
    return sendSuccess(res, 201, 'Patient created successfully', populated);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update patient profile
 * @route   PUT /api/patients/:id
 * @access  Private/Admin or Patient (own)
 */
const updatePatient = async (req, res, next) => {
  try {
    const patient = await Patient.findById(req.params.id);
    if (!patient) return sendError(res, 404, 'Patient not found');

    if (req.user.role === 'patient' && patient.user.toString() !== req.user._id.toString()) {
      return sendError(res, 403, 'You are not authorized to update this patient profile.');
    }

    const {
      dateOfBirth, gender, bloodGroup, address, emergencyContact,
      allergies, chronicConditions, insurance, height, weight,
    } = req.body;

    const updateData = {
      dateOfBirth, gender, bloodGroup, address, emergencyContact,
      allergies, chronicConditions, insurance, height, weight,
    };

    Object.keys(updateData).forEach((k) => updateData[k] === undefined && delete updateData[k]);

    const updated = await Patient.findByIdAndUpdate(req.params.id, updateData, {
      new: true,
      runValidators: true,
    }).populate('user', 'name email phone');

    return sendSuccess(res, 200, 'Patient profile updated successfully', updated);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete patient
 * @route   DELETE /api/patients/:id
 * @access  Private/Admin
 */
const deletePatient = async (req, res, next) => {
  try {
    const patient = await Patient.findById(req.params.id);
    if (!patient) return sendError(res, 404, 'Patient not found');

    const activeAppointments = await Appointment.countDocuments({
      patient: patient._id,
      status: { $in: ['scheduled', 'confirmed'] },
    });

    if (activeAppointments > 0) {
      return sendError(res, 409, `Cannot delete patient. There are ${activeAppointments} active appointment(s).`);
    }

    await User.findByIdAndDelete(patient.user);
    await Patient.findByIdAndDelete(patient._id);

    return sendSuccess(res, 200, 'Patient deleted successfully', null);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get patient's medical history (appointments + prescriptions)
 * @route   GET /api/patients/:id/history
 * @access  Private/Admin, Doctor, or Patient (own)
 */
const getPatientHistory = async (req, res, next) => {
  try {
    const patient = await Patient.findById(req.params.id);
    if (!patient) return sendError(res, 404, 'Patient not found');

    if (req.user.role === 'patient' && patient.user.toString() !== req.user._id.toString()) {
      return sendError(res, 403, 'Access denied.');
    }

    const appointments = await Appointment.find({ patient: patient._id })
      .populate({ path: 'doctor', populate: { path: 'user', select: 'name' } })
      .populate('department', 'name')
      .sort({ appointmentDate: -1 })
      .limit(20);

    return sendSuccess(res, 200, 'Patient history retrieved successfully', { patient, appointments });
  } catch (error) {
    next(error);
  }
};

module.exports = { getAllPatients, getPatientById, createPatient, updatePatient, deletePatient, getPatientHistory };
