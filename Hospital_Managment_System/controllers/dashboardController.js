const User = require('../models/User');
const Doctor = require('../models/Doctor');
const Patient = require('../models/Patient');
const Department = require('../models/Department');
const Appointment = require('../models/Appointment');
const Prescription = require('../models/Prescription');
const MedicalReport = require('../models/MedicalReport');
const { sendSuccess, sendError } = require('../utils/responseHelper');
const { getTodayRange, getCurrentMonthRange } = require('../utils/dateUtils');

/**
 * @desc    Get admin dashboard statistics
 * @route   GET /api/dashboard/admin
 * @access  Private/Admin
 */
const getAdminDashboard = async (req, res, next) => {
  try {
    const { start: todayStart, end: todayEnd } = getTodayRange();
    const { start: monthStart, end: monthEnd } = getCurrentMonthRange();

    const [
      totalDoctors,
      totalPatients,
      totalDepartments,
      totalAppointments,
      todayAppointments,
      monthAppointments,
      pendingAppointments,
      completedAppointments,
      cancelledAppointments,
      totalPrescriptions,
      totalReports,
      recentAppointments,
      appointmentsByDepartment,
      appointmentsByStatus,
      recentPatients,
    ] = await Promise.all([
      Doctor.countDocuments(),
      Patient.countDocuments(),
      Department.countDocuments({ isActive: true }),
      Appointment.countDocuments(),
      Appointment.countDocuments({ appointmentDate: { $gte: todayStart, $lte: todayEnd } }),
      Appointment.countDocuments({ appointmentDate: { $gte: monthStart, $lte: monthEnd } }),
      Appointment.countDocuments({ status: 'scheduled' }),
      Appointment.countDocuments({ status: 'completed' }),
      Appointment.countDocuments({ status: 'cancelled' }),
      Prescription.countDocuments(),
      MedicalReport.countDocuments(),
      Appointment.find()
        .populate({ path: 'doctor', populate: { path: 'user', select: 'name' } })
        .populate({ path: 'patient', populate: { path: 'user', select: 'name' } })
        .sort({ createdAt: -1 })
        .limit(5),
      Appointment.aggregate([
        { $group: { _id: '$department', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 5 },
        {
          $lookup: {
            from: 'departments',
            localField: '_id',
            foreignField: '_id',
            as: 'department',
          },
        },
        { $unwind: { path: '$department', preserveNullAndEmptyArrays: true } },
        { $project: { _id: 0, department: '$department.name', count: 1 } },
      ]),
      Appointment.aggregate([
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Patient.find()
        .populate('user', 'name email createdAt')
        .sort({ createdAt: -1 })
        .limit(5),
    ]);

    return sendSuccess(res, 200, 'Admin dashboard data retrieved successfully', {
      stats: {
        totalDoctors,
        totalPatients,
        totalDepartments,
        totalAppointments,
        todayAppointments,
        monthAppointments,
        pendingAppointments,
        completedAppointments,
        cancelledAppointments,
        totalPrescriptions,
        totalReports,
      },
      charts: {
        appointmentsByDepartment,
        appointmentsByStatus: appointmentsByStatus.map((s) => ({ status: s._id, count: s.count })),
      },
      recent: {
        appointments: recentAppointments,
        patients: recentPatients,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get doctor dashboard statistics
 * @route   GET /api/dashboard/doctor
 * @access  Private/Doctor
 */
const getDoctorDashboard = async (req, res, next) => {
  try {
    const doctor = await Doctor.findOne({ user: req.user._id });
    if (!doctor) return sendError(res, 404, 'Doctor profile not found');

    const { start: todayStart, end: todayEnd } = getTodayRange();
    const { start: monthStart, end: monthEnd } = getCurrentMonthRange();

    const [
      totalAppointments,
      todayAppointments,
      monthAppointments,
      pendingAppointments,
      completedAppointments,
      totalPrescriptions,
      totalPatients,
      recentAppointments,
      todaySchedule,
    ] = await Promise.all([
      Appointment.countDocuments({ doctor: doctor._id }),
      Appointment.countDocuments({ doctor: doctor._id, appointmentDate: { $gte: todayStart, $lte: todayEnd } }),
      Appointment.countDocuments({ doctor: doctor._id, appointmentDate: { $gte: monthStart, $lte: monthEnd } }),
      Appointment.countDocuments({ doctor: doctor._id, status: 'scheduled' }),
      Appointment.countDocuments({ doctor: doctor._id, status: 'completed' }),
      Prescription.countDocuments({ doctor: doctor._id }),
      Appointment.distinct('patient', { doctor: doctor._id }).then((ids) => ids.length),
      Appointment.find({ doctor: doctor._id })
        .populate({ path: 'patient', populate: { path: 'user', select: 'name email phone avatar' } })
        .sort({ createdAt: -1 })
        .limit(5),
      Appointment.find({
        doctor: doctor._id,
        appointmentDate: { $gte: todayStart, $lte: todayEnd },
        status: { $in: ['scheduled', 'confirmed'] },
      })
        .populate({ path: 'patient', populate: { path: 'user', select: 'name email phone' } })
        .sort({ timeSlot: 1 }),
    ]);

    return sendSuccess(res, 200, 'Doctor dashboard data retrieved successfully', {
      doctor: await Doctor.findById(doctor._id).populate('user', 'name email avatar').populate('department', 'name'),
      stats: {
        totalAppointments,
        todayAppointments,
        monthAppointments,
        pendingAppointments,
        completedAppointments,
        totalPrescriptions,
        totalPatients,
      },
      recent: { appointments: recentAppointments },
      todaySchedule,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get patient dashboard statistics
 * @route   GET /api/dashboard/patient
 * @access  Private/Patient
 */
const getPatientDashboard = async (req, res, next) => {
  try {
    const patient = await Patient.findOne({ user: req.user._id }).populate('user', 'name email phone avatar');
    if (!patient) return sendError(res, 404, 'Patient profile not found');

    const [
      totalAppointments,
      upcomingAppointments,
      completedAppointments,
      cancelledAppointments,
      totalPrescriptions,
      totalReports,
      recentAppointments,
      recentPrescriptions,
    ] = await Promise.all([
      Appointment.countDocuments({ patient: patient._id }),
      Appointment.countDocuments({ patient: patient._id, status: { $in: ['scheduled', 'confirmed'] } }),
      Appointment.countDocuments({ patient: patient._id, status: 'completed' }),
      Appointment.countDocuments({ patient: patient._id, status: 'cancelled' }),
      Prescription.countDocuments({ patient: patient._id }),
      MedicalReport.countDocuments({ patient: patient._id }),
      Appointment.find({ patient: patient._id })
        .populate({ path: 'doctor', populate: { path: 'user', select: 'name email avatar' } })
        .populate('department', 'name')
        .sort({ appointmentDate: -1 })
        .limit(5),
      Prescription.find({ patient: patient._id })
        .populate({ path: 'doctor', populate: { path: 'user', select: 'name' } })
        .sort({ createdAt: -1 })
        .limit(3),
    ]);

    return sendSuccess(res, 200, 'Patient dashboard data retrieved successfully', {
      patient,
      stats: {
        totalAppointments,
        upcomingAppointments,
        completedAppointments,
        cancelledAppointments,
        totalPrescriptions,
        totalReports,
      },
      recent: {
        appointments: recentAppointments,
        prescriptions: recentPrescriptions,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getAdminDashboard, getDoctorDashboard, getPatientDashboard };
