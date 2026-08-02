const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const Patient = require('../models/Patient');
const { sendSuccess, sendError, sendPaginated } = require('../utils/responseHelper');
const { sendAppointmentConfirmation, sendAppointmentCancellation } = require('../services/emailService');
const { getTodayRange } = require('../utils/dateUtils');

/**
 * @desc    Get all appointments
 * @route   GET /api/appointments
 * @access  Private/Admin
 */
const getAllAppointments = async (req, res, next) => {
  try {
    const { status, doctor, patient, department, date, page = 1, limit = 10 } = req.query;

    const filter = {};
    if (status) filter.status = status;
    if (doctor) filter.doctor = doctor;
    if (patient) filter.patient = patient;
    if (department) filter.department = department;
    if (date) {
      const d = new Date(date);
      filter.appointmentDate = {
        $gte: new Date(d.setHours(0, 0, 0, 0)),
        $lte: new Date(d.setHours(23, 59, 59, 999)),
      };
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const total = await Appointment.countDocuments(filter);
    const appointments = await Appointment.find(filter)
      .populate({ path: 'doctor', populate: { path: 'user', select: 'name email' } })
      .populate({ path: 'patient', populate: { path: 'user', select: 'name email phone' } })
      .populate('department', 'name')
      .skip(skip)
      .limit(parseInt(limit))
      .sort({ appointmentDate: -1 });

    return sendPaginated(res, 'Appointments retrieved successfully', appointments, page, limit, total);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get my appointments (doctor or patient)
 * @route   GET /api/appointments/my
 * @access  Private
 */
const getMyAppointments = async (req, res, next) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;
    const filter = {};
    if (status) filter.status = status;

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
    const total = await Appointment.countDocuments(filter);
    const appointments = await Appointment.find(filter)
      .populate({ path: 'doctor', populate: { path: 'user', select: 'name email avatar' } })
      .populate({ path: 'patient', populate: { path: 'user', select: 'name email phone' } })
      .populate('department', 'name')
      .skip(skip)
      .limit(parseInt(limit))
      .sort({ appointmentDate: -1 });

    return sendPaginated(res, 'Your appointments retrieved successfully', appointments, page, limit, total);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single appointment
 * @route   GET /api/appointments/:id
 * @access  Private
 */
const getAppointmentById = async (req, res, next) => {
  try {
    const appointment = await Appointment.findById(req.params.id)
      .populate({ path: 'doctor', populate: { path: 'user', select: 'name email avatar' } })
      .populate({ path: 'patient', populate: { path: 'user', select: 'name email phone' } })
      .populate('department', 'name');

    if (!appointment) return sendError(res, 404, 'Appointment not found');

    return sendSuccess(res, 200, 'Appointment retrieved successfully', appointment);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Book a new appointment
 * @route   POST /api/appointments
 * @access  Private/Patient or Admin
 */
const createAppointment = async (req, res, next) => {
  try {
    const { doctor: doctorId, patient: patientId, appointmentDate, timeSlot, reason, symptoms, type } = req.body;

    // Resolve patient
    let patient;
    if (req.user.role === 'patient') {
      patient = await Patient.findOne({ user: req.user._id });
      if (!patient) return sendError(res, 404, 'Patient profile not found');
    } else {
      if (!patientId) return sendError(res, 400, 'Patient ID is required for admin/doctor bookings');
      patient = await Patient.findById(patientId);
      if (!patient) return sendError(res, 404, 'Patient not found');
    }

    // Validate doctor
    const doctor = await Doctor.findById(doctorId).populate('user', 'name email');
    if (!doctor) return sendError(res, 404, 'Doctor not found');
    if (!doctor.isAvailable) return sendError(res, 400, 'Doctor is not currently available for appointments');

    // Check for slot conflict
    const conflict = await Appointment.findOne({
      doctor: doctorId,
      appointmentDate: new Date(appointmentDate),
      timeSlot,
      status: { $in: ['scheduled', 'confirmed'] },
    });
    if (conflict) return sendError(res, 409, `Time slot ${timeSlot} is already booked for this doctor on the selected date.`);

    // Generate token number (count of appointments for this doctor on this day + 1)
    const dayStart = new Date(new Date(appointmentDate).setHours(0, 0, 0, 0));
    const dayEnd = new Date(new Date(appointmentDate).setHours(23, 59, 59, 999));
    const dayCount = await Appointment.countDocuments({
      doctor: doctorId,
      appointmentDate: { $gte: dayStart, $lte: dayEnd },
    });

    const appointment = await Appointment.create({
      doctor: doctorId,
      patient: patient._id,
      appointmentDate,
      timeSlot,
      reason,
      symptoms,
      type: type || 'consultation',
      tokenNumber: dayCount + 1,
    });

    const populated = await Appointment.findById(appointment._id)
      .populate({ path: 'doctor', populate: { path: 'user', select: 'name email' } })
      .populate({ path: 'patient', populate: { path: 'user', select: 'name email phone' } })
      .populate('department', 'name');

    // Notify patient
    const patientUser = await patient.populate('user');
    sendAppointmentConfirmation(patientUser.user?.email, {
      appointmentDate,
      timeSlot,
      doctor: doctor.user.name,
      tokenNumber: appointment.tokenNumber,
    }).catch(console.error);

    return sendSuccess(res, 201, 'Appointment booked successfully', populated);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update appointment (status, notes, diagnosis)
 * @route   PUT /api/appointments/:id
 * @access  Private/Admin or Doctor
 */
const updateAppointment = async (req, res, next) => {
  try {
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) return sendError(res, 404, 'Appointment not found');

    // Doctors can only update their own appointments
    if (req.user.role === 'doctor') {
      const doctor = await Doctor.findOne({ user: req.user._id });
      if (!doctor || appointment.doctor.toString() !== doctor._id.toString()) {
        return sendError(res, 403, 'You can only update your own appointments.');
      }
    }

    const { status, notes, diagnosis, appointmentDate, timeSlot, symptoms } = req.body;

    if (status === 'completed') req.body.completedAt = new Date();

    const updateData = { status, notes, diagnosis, appointmentDate, timeSlot, symptoms };
    if (status === 'completed') updateData.completedAt = new Date();
    Object.keys(updateData).forEach((k) => updateData[k] === undefined && delete updateData[k]);

    const updated = await Appointment.findByIdAndUpdate(req.params.id, updateData, { new: true, runValidators: true })
      .populate({ path: 'doctor', populate: { path: 'user', select: 'name email' } })
      .populate({ path: 'patient', populate: { path: 'user', select: 'name email phone' } });

    return sendSuccess(res, 200, 'Appointment updated successfully', updated);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Cancel appointment
 * @route   PATCH /api/appointments/:id/cancel
 * @access  Private
 */
const cancelAppointment = async (req, res, next) => {
  try {
    const appointment = await Appointment.findById(req.params.id)
      .populate({ path: 'patient', populate: { path: 'user', select: 'name email' } });

    if (!appointment) return sendError(res, 404, 'Appointment not found');
    if (['completed', 'cancelled'].includes(appointment.status)) {
      return sendError(res, 400, `Cannot cancel an appointment that is already ${appointment.status}.`);
    }

    // Patients can only cancel their own appointments
    if (req.user.role === 'patient') {
      const patient = await Patient.findOne({ user: req.user._id });
      if (!patient || appointment.patient._id.toString() !== patient._id.toString()) {
        return sendError(res, 403, 'You can only cancel your own appointments.');
      }
    }

    appointment.status = 'cancelled';
    appointment.cancellationReason = req.body.reason || 'No reason provided';
    appointment.cancelledBy = req.user._id;
    await appointment.save();

    sendAppointmentCancellation(appointment.patient.user?.email, {
      appointmentDate: appointment.appointmentDate,
      timeSlot: appointment.timeSlot,
    }).catch(console.error);

    return sendSuccess(res, 200, 'Appointment cancelled successfully', appointment);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get today's appointments (for doctor dashboard)
 * @route   GET /api/appointments/today
 * @access  Private/Doctor or Admin
 */
const getTodaysAppointments = async (req, res, next) => {
  try {
    const { start, end } = getTodayRange();
    const filter = { appointmentDate: { $gte: start, $lte: end } };

    if (req.user.role === 'doctor') {
      const doctor = await Doctor.findOne({ user: req.user._id });
      if (!doctor) return sendError(res, 404, 'Doctor profile not found');
      filter.doctor = doctor._id;
    }

    const appointments = await Appointment.find(filter)
      .populate({ path: 'patient', populate: { path: 'user', select: 'name email phone avatar' } })
      .populate({ path: 'doctor', populate: { path: 'user', select: 'name email' } })
      .sort({ timeSlot: 1 });

    return sendSuccess(res, 200, "Today's appointments retrieved successfully", appointments);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllAppointments,
  getMyAppointments,
  getAppointmentById,
  createAppointment,
  updateAppointment,
  cancelAppointment,
  getTodaysAppointments,
};
