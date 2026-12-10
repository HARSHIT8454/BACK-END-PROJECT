const { body, param } = require('express-validator');
const { APPLICATION_STATUSES } = require('../models/Application');

const applyDriveRules = [
  body('driveId')
    .notEmpty()
    .withMessage('Drive ID is required')
    .isMongoId()
    .withMessage('Invalid drive ID'),
  body('coverNote')
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Cover note cannot exceed 1000 characters')
];

const updateStatusRules = [
  param('id').isMongoId().withMessage('Invalid application ID'),
  body('status')
    .notEmpty()
    .withMessage('Status is required')
    .isIn(APPLICATION_STATUSES)
    .withMessage(`Status must be one of: ${APPLICATION_STATUSES.join(', ')}`),
  body('adminRemarks')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Remarks cannot exceed 500 characters'),
  body('interviewSchedule.dateTime')
    .optional({ values: 'falsy' })
    .isISO8601()
    .withMessage('Interview date/time must be a valid ISO date')
];

const applicationIdRule = [param('id').isMongoId().withMessage('Invalid application ID')];
const driveApplicationsRule = [param('driveId').isMongoId().withMessage('Invalid drive ID')];

module.exports = {
  applyDriveRules,
  updateStatusRules,
  applicationIdRule,
  driveApplicationsRule
};
