const express = require('express');
const {
  applyToDrive,
  getMyApplications,
  withdrawApplication,
  getDriveApplications,
  updateApplicationStatus
} = require('../controllers/applicationController');
const { protect, authorize } = require('../middlewares/auth');
const validate = require('../middlewares/validate');
const {
  applyDriveRules,
  updateStatusRules,
  applicationIdRule,
  driveApplicationsRule
} = require('../validators/applicationValidator');

const router = express.Router();

router.post('/', protect, authorize('student'), applyDriveRules, validate, applyToDrive);
router.get('/my', protect, authorize('student'), getMyApplications);
router.patch(
  '/:id/withdraw',
  protect,
  authorize('student'),
  applicationIdRule,
  validate,
  withdrawApplication
);

router.get(
  '/drive/:driveId',
  protect,
  authorize('admin'),
  driveApplicationsRule,
  validate,
  getDriveApplications
);
router.patch(
  '/:id/status',
  protect,
  authorize('admin'),
  updateStatusRules,
  validate,
  updateApplicationStatus
);

module.exports = router;
