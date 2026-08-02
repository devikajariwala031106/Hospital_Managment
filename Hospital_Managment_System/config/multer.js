const multer = require('multer');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const fs = require('fs');

/**
 * Create storage engine for a given destination folder
 * @param {string} folder - subfolder inside uploads/
 */
const createStorage = (folder) => {
  const dest = path.join('uploads', folder);

  // Ensure directory exists
  if (!fs.existsSync(dest)) {
    fs.mkdirSync(dest, { recursive: true });
  }

  return multer.diskStorage({
    destination: (req, file, cb) => {
      cb(null, dest);
    },
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname);
      const uniqueName = `${uuidv4()}${ext}`;
      cb(null, uniqueName);
    },
  });
};

/**
 * File filter — allow only images for doctor photos
 */
const imageFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png|gif|webp/;
  const ext = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  const mime = allowedTypes.test(file.mimetype);
  if (ext && mime) {
    cb(null, true);
  } else {
    cb(new Error('Only image files are allowed (jpeg, jpg, png, gif, webp)'), false);
  }
};

/**
 * File filter — allow images and PDFs for reports
 */
const reportFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png|pdf/;
  const ext = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  const mimeTypes = ['image/jpeg', 'image/jpg', 'image/png', 'application/pdf'];
  const mime = mimeTypes.includes(file.mimetype);
  if (ext && mime) {
    cb(null, true);
  } else {
    cb(new Error('Only image and PDF files are allowed'), false);
  }
};

/** Multer config for doctor profile images */
const doctorPhotoUpload = multer({
  storage: createStorage('doctors'),
  limits: { fileSize: parseInt(process.env.MAX_FILE_SIZE) || 10 * 1024 * 1024 },
  fileFilter: imageFilter,
});

/** Multer config for medical reports */
const reportUpload = multer({
  storage: createStorage('reports'),
  limits: { fileSize: parseInt(process.env.MAX_FILE_SIZE) || 10 * 1024 * 1024 },
  fileFilter: reportFilter,
});

module.exports = { doctorPhotoUpload, reportUpload };
