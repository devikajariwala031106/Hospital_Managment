const Prescription = require('../models/Prescription');
const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const Patient = require('../models/Patient');
const { sendSuccess, sendError, sendPaginated } = require('../utils/responseHelper');

/**
 * @desc    Get all prescriptions (admin)
 * @route   GET /api/prescriptions
 * @access  Private/Admin
 */
const getAllPrescriptions = async (req, res, next) => {
  try {
    const { patient, doctor, page = 1, limit = 10 } = req.query;
    const filter = {};
    if (patient) filter.patient = patient;
    if (doctor) filter.doctor = doctor;

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const total = await Prescription.countDocuments(filter);
    const prescriptions = await Prescription.find(filter)
      .populate({ path: 'doctor', populate: { path: 'user', select: 'name' } })
      .populate({ path: 'patient', populate: { path: 'user', select: 'name email' } })
      .populate('appointment', 'appointmentDate timeSlot')
      .skip(skip)
      .limit(parseInt(limit))
      .sort({ createdAt: -1 });

    return sendPaginated(res, 'Prescriptions retrieved successfully', prescriptions, page, limit, total);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get my prescriptions
 * @route   GET /api/prescriptions/my
 * @access  Private/Doctor or Patient
 */
const getMyPrescriptions = async (req, res, next) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const filter = {};

    if (req.user.role === 'doctor') {
      const doctor = await Doctor.findOne({ user: req.user._id });
      if (!doctor) return sendError(res, 404, 'Doctor profile not found');
      filter.doctor = doctor._id;
    } else if (req.user.role === 'patient') {
      const patient = await Patient.findOne({ user: req.user._id });
      if (!patient) return sendError(res, 404, 'Patient profile not found');
      filter.patient = patient._id;
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const total = await Prescription.countDocuments(filter);
    const prescriptions = await Prescription.find(filter)
      .populate({ path: 'doctor', populate: { path: 'user', select: 'name email avatar' } })
      .populate({ path: 'patient', populate: { path: 'user', select: 'name email' } })
      .populate('appointment', 'appointmentDate timeSlot reason')
      .skip(skip)
      .limit(parseInt(limit))
      .sort({ createdAt: -1 });

    return sendPaginated(res, 'Your prescriptions retrieved successfully', prescriptions, page, limit, total);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single prescription
 * @route   GET /api/prescriptions/:id
 * @access  Private
 */
const getPrescriptionById = async (req, res, next) => {
  try {
    const prescription = await Prescription.findById(req.params.id)
      .populate({ path: 'doctor', populate: { path: 'user', select: 'name email' } })
      .populate({ path: 'patient', populate: { path: 'user', select: 'name email phone' } })
      .populate('appointment');

    if (!prescription) return sendError(res, 404, 'Prescription not found');

    return sendSuccess(res, 200, 'Prescription retrieved successfully', prescription);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create a prescription
 * @route   POST /api/prescriptions
 * @access  Private/Doctor
 */
const createPrescription = async (req, res, next) => {
  try {
    const { appointment: appointmentId, medications, diagnosis, notes, followUpDate } = req.body;

    // Validate appointment exists
    const appointment = await Appointment.findById(appointmentId).populate('patient');
    if (!appointment) return sendError(res, 404, 'Appointment not found');

    // Only the appointment's doctor can create prescription
    const doctor = await Doctor.findOne({ user: req.user._id });
    if (!doctor) return sendError(res, 404, 'Doctor profile not found');
    if (appointment.doctor.toString() !== doctor._id.toString()) {
      return sendError(res, 403, 'You can only create prescriptions for your own appointments.');
    }

    // Check if prescription already exists for this appointment
    const existing = await Prescription.findOne({ appointment: appointmentId });
    if (existing) return sendError(res, 409, 'A prescription already exists for this appointment.');

    const prescription = await Prescription.create({
      appointment: appointmentId,
      doctor: doctor._id,
      patient: appointment.patient,
      medications,
      diagnosis,
      notes,
      followUpDate,
    });

    // Mark appointment as completed
    await Appointment.findByIdAndUpdate(appointmentId, {
      status: 'completed',
      diagnosis,
      completedAt: new Date(),
    });

    const populated = await Prescription.findById(prescription._id)
      .populate({ path: 'doctor', populate: { path: 'user', select: 'name email' } })
      .populate({ path: 'patient', populate: { path: 'user', select: 'name email' } })
      .populate('appointment', 'appointmentDate timeSlot reason');

    return sendSuccess(res, 201, 'Prescription created successfully', populated);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update prescription
 * @route   PUT /api/prescriptions/:id
 * @access  Private/Doctor (own only)
 */
const updatePrescription = async (req, res, next) => {
  try {
    const prescription = await Prescription.findById(req.params.id);
    if (!prescription) return sendError(res, 404, 'Prescription not found');

    const doctor = await Doctor.findOne({ user: req.user._id });
    if (!doctor || prescription.doctor.toString() !== doctor._id.toString()) {
      return sendError(res, 403, 'You can only update your own prescriptions.');
    }

    const { medications, diagnosis, notes, followUpDate, isActive } = req.body;
    const updateData = { medications, diagnosis, notes, followUpDate, isActive };
    Object.keys(updateData).forEach((k) => updateData[k] === undefined && delete updateData[k]);

    const updated = await Prescription.findByIdAndUpdate(req.params.id, updateData, { new: true, runValidators: true })
      .populate({ path: 'doctor', populate: { path: 'user', select: 'name' } })
      .populate({ path: 'patient', populate: { path: 'user', select: 'name email' } });

    return sendSuccess(res, 200, 'Prescription updated successfully', updated);
  } catch (error) {
    next(error);
  }
};

module.exports = { getAllPrescriptions, getMyPrescriptions, getPrescriptionById, createPrescription, updatePrescription };
