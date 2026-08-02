const mongoose = require('mongoose');

const AppointmentSchema = new mongoose.Schema(
  {
    patient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Patient',
      required: [true, 'Patient is required'],
    },
    doctor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Doctor',
      required: [true, 'Doctor is required'],
    },
    department: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Department',
    },
    appointmentDate: {
      type: Date,
      required: [true, 'Appointment date is required'],
    },
    timeSlot: {
      type: String,
      required: [true, 'Time slot is required'],
      match: [/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Time slot must be in HH:MM format'],
    },
    type: {
      type: String,
      enum: ['consultation', 'follow-up', 'emergency', 'routine'],
      default: 'consultation',
    },
    status: {
      type: String,
      enum: ['scheduled', 'confirmed', 'completed', 'cancelled', 'no-show'],
      default: 'scheduled',
    },
    reason: {
      type: String,
      required: [true, 'Reason for appointment is required'],
      trim: true,
      maxlength: [500, 'Reason cannot exceed 500 characters'],
    },
    symptoms: {
      type: String,
      trim: true,
      maxlength: [1000, 'Symptoms description cannot exceed 1000 characters'],
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [1000, 'Notes cannot exceed 1000 characters'],
    },
    diagnosis: {
      type: String,
      trim: true,
      maxlength: [1000, 'Diagnosis cannot exceed 1000 characters'],
    },
    cancellationReason: {
      type: String,
      trim: true,
    },
    cancelledBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    completedAt: {
      type: Date,
      default: null,
    },
    tokenNumber: {
      type: Number,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// Index for efficient queries
AppointmentSchema.index({ doctor: 1, appointmentDate: 1, timeSlot: 1 });
AppointmentSchema.index({ patient: 1, status: 1 });
AppointmentSchema.index({ status: 1, appointmentDate: 1 });

// Pre-save: auto-fill department from doctor
AppointmentSchema.pre('save', async function (next) {
  if (this.isNew && !this.department) {
    try {
      const Doctor = mongoose.model('Doctor');
      const doctor = await Doctor.findById(this.doctor);
      if (doctor) this.department = doctor.department;
    } catch (err) {
      // Non-fatal
    }
  }
  next();
});

module.exports = mongoose.model('Appointment', AppointmentSchema);
