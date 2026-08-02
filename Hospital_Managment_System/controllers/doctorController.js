const User = require('../models/User');
const Doctor = require('../models/Doctor');
const Appointment = require('../models/Appointment');
const { sendSuccess, sendError, sendPaginated } = require('../utils/responseHelper');

/**
 * @desc    Get all doctors
 * @route   GET /api/doctors
 * @access  Public
 */
const getAllDoctors = async (req, res, next) => {
  try {
    const { department, specialization, isAvailable, page = 1, limit = 10, search } = req.query;

    const filter = {};
    if (department) filter.department = department;
    if (specialization) filter.specialization = { $regex: specialization, $options: 'i' };
    if (isAvailable !== undefined) filter.isAvailable = isAvailable === 'true';

    let userFilter = {};
    if (search) {
      const users = await User.find({
        name: { $regex: search, $options: 'i' },
        role: 'doctor',
      }).select('_id');
      filter.user = { $in: users.map((u) => u._id) };
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const total = await Doctor.countDocuments(filter);
    const doctors = await Doctor.find(filter)
      .populate('user', 'name email phone avatar isActive')
      .populate('department', 'name')
      .populate('appointmentCount')
      .skip(skip)
      .limit(parseInt(limit))
      .sort({ createdAt: -1 });

    return sendPaginated(res, 'Doctors retrieved successfully', doctors, page, limit, total);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single doctor
 * @route   GET /api/doctors/:id
 * @access  Public
 */
const getDoctorById = async (req, res, next) => {
  try {
    const doctor = await Doctor.findById(req.params.id)
      .populate('user', 'name email phone avatar')
      .populate('department', 'name description');

    if (!doctor) return sendError(res, 404, 'Doctor not found');

    return sendSuccess(res, 200, 'Doctor retrieved successfully', doctor);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create a new doctor (admin creates doctor account)
 * @route   POST /api/doctors
 * @access  Private/Admin
 */
const createDoctor = async (req, res, next) => {
  try {
    const {
      name, email, password, phone,
      department, specialization, qualifications,
      experience, consultationFee, availableDays,
      availableTimeStart, availableTimeEnd, bio, registrationNumber,
    } = req.body;

    // Check if email already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) return sendError(res, 409, 'A user with this email already exists.');

    // Create user account
    const user = await User.create({ name, email, password, role: 'doctor', phone });

    // Create doctor profile
    const photo = req.file ? req.file.path.replace(/\\/g, '/') : null;
    const doctor = await Doctor.create({
      user: user._id,
      department,
      specialization,
      qualifications: qualifications || [],
      experience: experience || 0,
      consultationFee: consultationFee || 0,
      availableDays: availableDays || ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
      availableTimeStart: availableTimeStart || '09:00',
      availableTimeEnd: availableTimeEnd || '17:00',
      bio,
      registrationNumber,
      photo,
    });

    const populatedDoctor = await Doctor.findById(doctor._id)
      .populate('user', 'name email phone avatar')
      .populate('department', 'name');

    return sendSuccess(res, 201, 'Doctor created successfully', populatedDoctor);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update doctor profile
 * @route   PUT /api/doctors/:id
 * @access  Private/Admin or Doctor (own profile)
 */
const updateDoctor = async (req, res, next) => {
  try {
    const doctor = await Doctor.findById(req.params.id);
    if (!doctor) return sendError(res, 404, 'Doctor not found');

    // Doctors can only update their own profile
    if (req.user.role === 'doctor' && doctor.user.toString() !== req.user._id.toString()) {
      return sendError(res, 403, 'You are not authorized to update this doctor profile.');
    }

    const {
      department, specialization, qualifications, experience,
      consultationFee, availableDays, availableTimeStart,
      availableTimeEnd, bio, registrationNumber, isAvailable,
    } = req.body;

    const updateData = {
      department, specialization, qualifications, experience,
      consultationFee, availableDays, availableTimeStart,
      availableTimeEnd, bio, registrationNumber, isAvailable,
    };

    if (req.file) {
      updateData.photo = req.file.path.replace(/\\/g, '/');
    }

    // Remove undefined keys
    Object.keys(updateData).forEach((k) => updateData[k] === undefined && delete updateData[k]);

    const updatedDoctor = await Doctor.findByIdAndUpdate(req.params.id, updateData, {
      new: true,
      runValidators: true,
    })
      .populate('user', 'name email phone avatar')
      .populate('department', 'name');

    return sendSuccess(res, 200, 'Doctor profile updated successfully', updatedDoctor);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete doctor
 * @route   DELETE /api/doctors/:id
 * @access  Private/Admin
 */
const deleteDoctor = async (req, res, next) => {
  try {
    const doctor = await Doctor.findById(req.params.id);
    if (!doctor) return sendError(res, 404, 'Doctor not found');

    // Check for active appointments
    const activeAppointments = await Appointment.countDocuments({
      doctor: doctor._id,
      status: { $in: ['scheduled', 'confirmed'] },
    });

    if (activeAppointments > 0) {
      return sendError(res, 409, `Cannot delete doctor. There are ${activeAppointments} active appointment(s). Please cancel or complete them first.`);
    }

    await User.findByIdAndDelete(doctor.user);
    await Doctor.findByIdAndDelete(doctor._id);

    return sendSuccess(res, 200, 'Doctor deleted successfully', null);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get doctor's schedule / available slots
 * @route   GET /api/doctors/:id/schedule
 * @access  Public
 */
const getDoctorSchedule = async (req, res, next) => {
  try {
    const { date } = req.query;
    const doctor = await Doctor.findById(req.params.id);
    if (!doctor) return sendError(res, 404, 'Doctor not found');

    const queryDate = date ? new Date(date) : new Date();
    const startOfDay = new Date(queryDate.setHours(0, 0, 0, 0));
    const endOfDay = new Date(queryDate.setHours(23, 59, 59, 999));

    const bookedSlots = await Appointment.find({
      doctor: doctor._id,
      appointmentDate: { $gte: startOfDay, $lte: endOfDay },
      status: { $in: ['scheduled', 'confirmed'] },
    }).select('timeSlot status');

    return sendSuccess(res, 200, 'Doctor schedule retrieved successfully', {
      doctor: req.params.id,
      date: date || new Date().toISOString().split('T')[0],
      availableDays: doctor.availableDays,
      workingHours: { start: doctor.availableTimeStart, end: doctor.availableTimeEnd },
      bookedSlots: bookedSlots.map((a) => ({ timeSlot: a.timeSlot, status: a.status })),
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getAllDoctors, getDoctorById, createDoctor, updateDoctor, deleteDoctor, getDoctorSchedule };
