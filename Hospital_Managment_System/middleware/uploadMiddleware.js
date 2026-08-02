const { doctorPhotoUpload, reportUpload } = require('../config/multer');
const { sendError } = require('../utils/responseHelper');

/**
 * Wrap multer upload with error handling
 * @param {Function} uploadFn - Multer upload function
 * @returns {Function} Express middleware
 */
const handleUpload = (uploadFn) => {
  return (req, res, next) => {
    uploadFn(req, res, (err) => {
      if (err) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          return sendError(res, 400, 'File size exceeds the allowed limit (10MB)');
        }
        if (err.code === 'LIMIT_FILE_COUNT') {
          return sendError(res, 400, 'Too many files uploaded at once');
        }
        if (err.code === 'LIMIT_UNEXPECTED_FILE') {
          return sendError(res, 400, `Unexpected field: ${err.field}`);
        }
        return sendError(res, 400, err.message || 'File upload error');
      }
      next();
    });
  };
};

/**
 * Upload single doctor profile photo
 * Field name: 'photo'
 */
const uploadDoctorPhoto = handleUpload(doctorPhotoUpload.single('photo'));

/**
 * Upload single report file
 * Field name: 'file'
 */
const uploadReportFile = handleUpload(reportUpload.single('file'));

/**
 * Upload multiple report files (max 5)
 * Field name: 'files'
 */
const uploadReportFiles = handleUpload(reportUpload.array('files', 5));

module.exports = { uploadDoctorPhoto, uploadReportFile, uploadReportFiles };
