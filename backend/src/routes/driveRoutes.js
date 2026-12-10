const express = require('express');
const {
  getDrives,
  getDriveById,
  createDrive,
  updateDrive,
  deleteDrive,
  downloadJd
} = require('../controllers/driveController');
const { protect, optionalAuth, authorize } = require('../middlewares/auth');
const { uploadJd } = require('../middlewares/upload');
const validate = require('../middlewares/validate');
const {
  createDriveRules,
  updateDriveRules,
  driveIdParamRule
} = require('../validators/driveValidator');

const router = express.Router();

router.get('/', optionalAuth, getDrives);
router.get('/:id', optionalAuth, driveIdParamRule, validate, getDriveById);
router.get('/:id/jd', driveIdParamRule, validate, downloadJd);

router.post(
  '/',
  protect,
  authorize('admin'),
  uploadJd.single('jdFile'),
  createDriveRules,
  validate,
  createDrive
);

router.patch(
  '/:id',
  protect,
  authorize('admin'),
  uploadJd.single('jdFile'),
  updateDriveRules,
  validate,
  updateDrive
);

router.delete('/:id', protect, authorize('admin'), driveIdParamRule, validate, deleteDrive);

module.exports = router;
