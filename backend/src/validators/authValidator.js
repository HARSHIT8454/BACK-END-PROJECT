const { body } = require('express-validator');
const { ALLOWED_BRANCHES } = require('../models/User');

const registerRules = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Name is required')
    .isLength({ min: 2, max: 80 })
    .withMessage('Name must be between 2 and 80 characters'),
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email is required')
    .isEmail()
    .withMessage('Must be a valid email address')
    .normalizeEmail(),
  body('password')
    .notEmpty()
    .withMessage('Password is required')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters'),
  body('role')
    .optional()
    .isIn(['student', 'admin'])
    .withMessage('Role must be student or admin'),
  body('rollNumber').optional().trim().isLength({ max: 30 }).withMessage('Roll number too long'),
  body('branch')
    .optional()
    .isIn(ALLOWED_BRANCHES)
    .withMessage(`Branch must be one of: ${ALLOWED_BRANCHES.join(', ')}`),
  body('batchYear')
    .optional()
    .isInt({ min: 2020, max: 2035 })
    .withMessage('Batch year must be between 2020 and 2035'),
  body('cgpa')
    .optional()
    .isFloat({ min: 0, max: 10 })
    .withMessage('CGPA must be between 0 and 10'),
  body('activeBacklogs')
    .optional()
    .isInt({ min: 0, max: 20 })
    .withMessage('Active backlogs must be between 0 and 20')
];

const loginRules = [
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email is required')
    .isEmail()
    .withMessage('Valid email is required'),
  body('password').notEmpty().withMessage('Password is required')
];

const updateProfileRules = [
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 80 })
    .withMessage('Name must be between 2 and 80 characters'),
  body('branch')
    .optional()
    .isIn(ALLOWED_BRANCHES)
    .withMessage(`Branch must be one of: ${ALLOWED_BRANCHES.join(', ')}`),
  body('batchYear')
    .optional()
    .isInt({ min: 2020, max: 2035 })
    .withMessage('Batch year must be between 2020 and 2035'),
  body('cgpa')
    .optional()
    .isFloat({ min: 0, max: 10 })
    .withMessage('CGPA must be between 0 and 10'),
  body('activeBacklogs')
    .optional()
    .isInt({ min: 0, max: 20 })
    .withMessage('Active backlogs must be between 0 and 20'),
  body('phone')
    .optional()
    .trim()
    .isLength({ max: 20 })
    .withMessage('Phone number cannot exceed 20 characters'),
  body('skills').optional().isArray().withMessage('Skills must be an array of strings')
];

const changePasswordRules = [
  body('currentPassword').notEmpty().withMessage('Current password is required'),
  body('newPassword')
    .notEmpty()
    .withMessage('New password is required')
    .isLength({ min: 6 })
    .withMessage('New password must be at least 6 characters')
];

module.exports = {
  registerRules,
  loginRules,
  updateProfileRules,
  changePasswordRules
};
