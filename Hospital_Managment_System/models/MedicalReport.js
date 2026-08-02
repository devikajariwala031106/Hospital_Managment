const mongoose = require('mongoose');

const MedicalReportSchema = new mongoose.Schema(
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
    appointment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Appointment',
      default: null,
    },
    title: {
      type: String,
      required: [true, 'Report title is required'],
      trim: true,
      maxlength: [200, 'Title cannot exceed 200 characters'],
    },
    reportType: {
      type: String,
      enum: ['lab', 'radiology', 'pathology', 'general', 'discharge', 'other'],
      default: 'general',
    },
    description: {
      type: String,
      trim: true,
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
    },
    findings: {
      type: String,
      trim: true,
      maxlength: [2000, 'Findings cannot exceed 2000 characters'],
    },
    recommendations: {
      type: String,
      trim: true,
      maxlength: [1000, 'Recommendations cannot exceed 1000 characters'],
    },
    files: [
      {
        originalName: { type: String },
        filename: { type: String },
        path: { type: String },
        mimetype: { type: String },
        size: { type: Number },
        uploadedAt: { type: Date, default: Date.now },
      },
    ],
    reportDate: {
      type: Date,
      default: Date.now,
    },
    isConfidential: {
      type: Boolean,
      default: false,
    },
    tags: [
      {
        type: String,
        trim: true,
      },
    ],
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

MedicalReportSchema.index({ patient: 1, reportDate: -1 });
MedicalReportSchema.index({ doctor: 1 });
MedicalReportSchema.index({ reportType: 1 });

module.exports = mongoose.model('MedicalReport', MedicalReportSchema);
