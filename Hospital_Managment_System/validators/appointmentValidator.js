const { body, param } = require('express-validator');

/**
 * Validators for appointment routes
 */
const createAppointmentValidator = [
  body('doctor')
    .notEmpty().withMessage('Doctor ID is required')
    .isMongoId().withMessage('Invalid doctor ID'),

  body('patient')
    .optional()
    .isMongoId().withMessage('Invalid patient ID'),

  body('appointmentDate')
    .notEmpty().withMessage('Appointment date is required')
    .isISO8601().withMessage('Appointment date must be a valid ISO8601 date'),

  body('timeSlot')
    .notEmpty().withMessage('Time slot is required')
    .matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).withMessage('Time slot must be in HH:MM format'),

  body('reason')
    .trim()
    .notEmpty().withMessage('Reason for appointment is required')
    .isLength({ max: 500 }).withMessage('Reason cannot exceed 500 characters'),

  body('type')
    .optional()
    .isIn(['consultation', 'follow-up', 'emergency', 'routine']).withMessage('Invalid appointment type'),
];

const updateAppointmentValidator = [
  body('status')
    .optional()
    .isIn(['scheduled', 'confirmed', 'completed', 'cancelled', 'no-show'])
    .withMessage('Invalid appointment status'),

  body('appointmentDate')
    .optional()
    .isISO8601().withMessage('Appointment date must be a valid ISO8601 date'),

  body('timeSlot')
    .optional()
    .matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).withMessage('Time slot must be in HH:MM format'),
];

/**
 * Validators for prescription routes
 */
const createPrescriptionValidator = [
  body('appointment')
    .notEmpty().withMessage('Appointment ID is required')
    .isMongoId().withMessage('Invalid appointment ID'),

  body('medications')
    .isArray({ min: 1 }).withMessage('At least one medication is required'),

  body('medications.*.name')
    .notEmpty().withMessage('Medication name is required'),

  body('medications.*.dosage')
    .notEmpty().withMessage('Medication dosage is required'),

  body('medications.*.frequency')
    .notEmpty().withMessage('Medication frequency is required'),

  body('medications.*.duration')
    .notEmpty().withMessage('Medication duration is required'),
];

/**
 * Validators for department routes
 */
const createDepartmentValidator = [
  body('name')
    .trim()
    .notEmpty().withMessage('Department name is required')
    .isLength({ min: 2, max: 100 }).withMessage('Department name must be between 2 and 100 characters'),

  body('description')
    .optional()
    .trim()
    .isLength({ max: 500 }).withMessage('Description cannot exceed 500 characters'),
];

/**
 * Validators for doctor routes
 */
const createDoctorValidator = [
  body('name')
    .trim()
    .notEmpty().withMessage('Doctor name is required'),

  body('email')
    .trim()
    .notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Please provide a valid email'),

  body('password')
    .notEmpty().withMessage('Password is required')
    .isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),

  body('specialization')
    .trim()
    .notEmpty().withMessage('Specialization is required'),

  body('department')
    .notEmpty().withMessage('Department ID is required')
    .isMongoId().withMessage('Invalid department ID'),
];

/**
 * Validators for patient routes
 */
const createPatientValidator = [
  body('name')
    .trim()
    .notEmpty().withMessage('Patient name is required'),

  body('email')
    .trim()
    .notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Please provide a valid email'),

  body('password')
    .notEmpty().withMessage('Password is required')
    .isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),

  body('dateOfBirth')
    .optional()
    .isISO8601().withMessage('Date of birth must be a valid date'),

  body('gender')
    .optional()
    .isIn(['male', 'female', 'other']).withMessage('Gender must be male, female, or other'),

  body('bloodGroup')
    .optional()
    .isIn(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'])
    .withMessage('Invalid blood group'),
];

module.exports = {
  createAppointmentValidator,
  updateAppointmentValidator,
  createPrescriptionValidator,
  createDepartmentValidator,
  createDoctorValidator,
  createPatientValidator,
};
