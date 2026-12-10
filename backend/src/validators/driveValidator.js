const { body, param } = require('express-validator');

const createDriveRules = [
  body('companyName').trim().notEmpty().withMessage('Company name is required'),
  body('role').trim().notEmpty().withMessage('Role is required'),
  body('jobType')
    .optional()
    .isIn(['Full-Time', 'Internship', 'Internship + PPO'])
    .withMessage('Invalid job type'),
  body('location').trim().notEmpty().withMessage('Location is required'),
  body('ctcLpa')
    .notEmpty()
    .withMessage('CTC (LPA) is required')
    .isFloat({ min: 0 })
    .withMessage('CTC must be a non-negative number'),
  body('stipendPerMonth')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Stipend must be a non-negative number'),
  body('description')
    .trim()
    .isLength({ min: 15 })
    .withMessage('Description must be at least 15 characters'),
  body('deadline')
    .notEmpty()
    .withMessage('Application deadline is required')
    .isISO8601()
    .withMessage('Deadline must be a valid ISO date'),
  body('driveDate')
    .optional({ values: 'falsy' })
    .isISO8601()
    .withMessage('Drive date must be a valid ISO date')
];

const updateDriveRules = [
  param('id').isMongoId().withMessage('Invalid drive ID'),
  body('jobType')
    .optional()
    .isIn(['Full-Time', 'Internship', 'Internship + PPO'])
    .withMessage('Invalid job type'),
  body('ctcLpa')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('CTC must be a non-negative number'),
  body('status')
    .optional()
    .isIn(['open', 'closed', 'completed'])
    .withMessage('Status must be open, closed, or completed'),
  body('deadline')
    .optional()
    .isISO8601()
    .withMessage('Deadline must be a valid ISO date')
];

const driveIdParamRule = [param('id').isMongoId().withMessage('Invalid drive ID')];

module.exports = { createDriveRules, updateDriveRules, driveIdParamRule };
