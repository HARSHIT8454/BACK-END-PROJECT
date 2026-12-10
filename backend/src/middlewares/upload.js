const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');
const { ensureDirExists } = require('../utils/fileHelper');

const createPdfStorage = (subFolder) => {
  const targetDir = path.join(env.uploadRoot, subFolder);
  ensureDirExists(targetDir);

  return multer.diskStorage({
    destination(_req, _file, cb) {
      ensureDirExists(targetDir);
      cb(null, targetDir);
    },
    filename(req, file, cb) {
      const userId = req.user ? req.user._id.toString() : 'anon';
      const randomHex = crypto.randomBytes(6).toString('hex');
      const ext = path.extname(file.originalname).toLowerCase() || '.pdf';
      cb(null, `${subFolder}-${userId}-${Date.now()}-${randomHex}${ext}`);
    }
  });
};

const pdfFileFilter = (_req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  const isPdfMime = file.mimetype === 'application/pdf';
  const isPdfExt = ext === '.pdf';

  if (isPdfMime && isPdfExt) {
    return cb(null, true);
  }
  return cb(new ApiError(400, 'Only PDF files (.pdf) are allowed for upload.'), false);
};

const uploadResume = multer({
  storage: createPdfStorage('resumes'),
  fileFilter: pdfFileFilter,
  limits: {
    fileSize: env.maxFileSizeBytes,
    files: 1
  }
});

const uploadJd = multer({
  storage: createPdfStorage('jds'),
  fileFilter: pdfFileFilter,
  limits: {
    fileSize: env.maxFileSizeBytes,
    files: 1
  }
});

module.exports = { uploadResume, uploadJd };
