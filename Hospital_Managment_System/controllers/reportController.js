const MedicalReport = require('../models/MedicalReport');
const Doctor = require('../models/Doctor');
const Patient = require('../models/Patient');
const path = require('path');
const { sendSuccess, sendError, sendPaginated } = require('../utils/responseHelper');

/**
 * @desc    Get all medical reports
 * @route   GET /api/reports
 * @access  Private/Admin
 */
const getAllReports = async (req, res, next) => {
  try {
    const { patient, doctor, reportType, page = 1, limit = 10 } = req.query;
    const filter = {};
    if (patient) filter.patient = patient;
    if (doctor) filter.doctor = doctor;
    if (reportType) filter.reportType = reportType;

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const total = await MedicalReport.countDocuments(filter);
    const reports = await MedicalReport.find(filter)
      .populate({ path: 'doctor', populate: { path: 'user', select: 'name email' } })
      .populate({ path: 'patient', populate: { path: 'user', select: 'name email' } })
      .skip(skip)
      .limit(parseInt(limit))
      .sort({ reportDate: -1 });

    return sendPaginated(res, 'Reports retrieved successfully', reports, page, limit, total);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get my reports (doctor or patient)
 * @route   GET /api/reports/my
 * @access  Private
 */
const getMyReports = async (req, res, next) => {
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
    const total = await MedicalReport.countDocuments(filter);
    const reports = await MedicalReport.find(filter)
      .populate({ path: 'doctor', populate: { path: 'user', select: 'name email avatar' } })
      .populate({ path: 'patient', populate: { path: 'user', select: 'name email' } })
      .skip(skip)
      .limit(parseInt(limit))
      .sort({ reportDate: -1 });

    return sendPaginated(res, 'Your reports retrieved successfully', reports, page, limit, total);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single report
 * @route   GET /api/reports/:id
 * @access  Private
 */
const getReportById = async (req, res, next) => {
  try {
    const report = await MedicalReport.findById(req.params.id)
      .populate({ path: 'doctor', populate: { path: 'user', select: 'name email' } })
      .populate({ path: 'patient', populate: { path: 'user', select: 'name email phone' } })
      .populate('appointment', 'appointmentDate timeSlot');

    if (!report) return sendError(res, 404, 'Medical report not found');

    return sendSuccess(res, 200, 'Report retrieved successfully', report);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create a medical report with file upload
 * @route   POST /api/reports
 * @access  Private/Doctor or Admin
 */
const createReport = async (req, res, next) => {
  try {
    const {
      patient: patientId, appointment, title, reportType,
      description, findings, recommendations, tags, isConfidential,
    } = req.body;

    const doctor = await Doctor.findOne({ user: req.user._id });
    if (req.user.role === 'doctor' && !doctor) {
      return sendError(res, 404, 'Doctor profile not found');
    }

    const patient = await Patient.findById(patientId);
    if (!patient) return sendError(res, 404, 'Patient not found');

    // Build files array from uploaded files
    const files = [];
    if (req.files && req.files.length > 0) {
      req.files.forEach((file) => {
        files.push({
          originalName: file.originalname,
          filename: file.filename,
          path: file.path.replace(/\\/g, '/'),
          mimetype: file.mimetype,
          size: file.size,
        });
      });
    } else if (req.file) {
      files.push({
        originalName: req.file.originalname,
        filename: req.file.filename,
        path: req.file.path.replace(/\\/g, '/'),
        mimetype: req.file.mimetype,
        size: req.file.size,
      });
    }

    const report = await MedicalReport.create({
      patient: patientId,
      doctor: doctor ? doctor._id : req.body.doctor,
      appointment: appointment || null,
      title,
      reportType: reportType || 'general',
      description,
      findings,
      recommendations,
      files,
      tags: tags ? (Array.isArray(tags) ? tags : [tags]) : [],
      isConfidential: isConfidential === 'true' || isConfidential === true,
    });

    const populated = await MedicalReport.findById(report._id)
      .populate({ path: 'doctor', populate: { path: 'user', select: 'name email' } })
      .populate({ path: 'patient', populate: { path: 'user', select: 'name email' } });

    return sendSuccess(res, 201, 'Medical report created successfully', populated);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update report
 * @route   PUT /api/reports/:id
 * @access  Private/Doctor (own) or Admin
 */
const updateReport = async (req, res, next) => {
  try {
    const report = await MedicalReport.findById(req.params.id);
    if (!report) return sendError(res, 404, 'Report not found');

    if (req.user.role === 'doctor') {
      const doctor = await Doctor.findOne({ user: req.user._id });
      if (!doctor || report.doctor.toString() !== doctor._id.toString()) {
        return sendError(res, 403, 'You can only update your own reports.');
      }
    }

    const { title, reportType, description, findings, recommendations, tags, isConfidential } = req.body;
    const updateData = { title, reportType, description, findings, recommendations, tags, isConfidential };
    Object.keys(updateData).forEach((k) => updateData[k] === undefined && delete updateData[k]);

    const updated = await MedicalReport.findByIdAndUpdate(req.params.id, updateData, { new: true, runValidators: true })
      .populate({ path: 'doctor', populate: { path: 'user', select: 'name email' } })
      .populate({ path: 'patient', populate: { path: 'user', select: 'name email' } });

    return sendSuccess(res, 200, 'Report updated successfully', updated);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete report
 * @route   DELETE /api/reports/:id
 * @access  Private/Admin or Doctor (own)
 */
const deleteReport = async (req, res, next) => {
  try {
    const report = await MedicalReport.findById(req.params.id);
    if (!report) return sendError(res, 404, 'Report not found');

    if (req.user.role === 'doctor') {
      const doctor = await Doctor.findOne({ user: req.user._id });
      if (!doctor || report.doctor.toString() !== doctor._id.toString()) {
        return sendError(res, 403, 'You can only delete your own reports.');
      }
    }

    await MedicalReport.findByIdAndDelete(req.params.id);
    return sendSuccess(res, 200, 'Report deleted successfully', null);
  } catch (error) {
    next(error);
  }
};

module.exports = { getAllReports, getMyReports, getReportById, createReport, updateReport, deleteReport };
