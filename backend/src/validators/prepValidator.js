const { body, param } = require('express-validator');

const createPrepRules = [
  body('title')
    .trim()
    .isLength({ min: 5, max: 150 })
    .withMessage('Title must be between 5 and 150 characters'),
  body('companyName').trim().notEmpty().withMessage('Company name is required'),
  body('role').trim().notEmpty().withMessage('Role is required'),
  body('difficulty')
    .optional()
    .isIn(['Easy', 'Medium', 'Hard'])
    .withMessage('Difficulty must be Easy, Medium, or Hard'),
  body('roundType')
    .optional()
    .isIn([
      'Online Assessment',
      'Technical Interview',
      'HR Interview',
      'System Design',
      'Complete Experience'
    ])
    .withMessage('Invalid round type'),
  body('content')
    .trim()
    .isLength({ min: 20 })
    .withMessage('Content must be at least 20 characters'),
  body('tips').optional().isArray().withMessage('Tips must be an array'),
  body('tags').optional().isArray().withMessage('Tags must be an array')
];

const updatePrepRules = [
  param('id').isMongoId().withMessage('Invalid prep resource ID'),
  body('title')
    .optional()
    .trim()
    .isLength({ min: 5, max: 150 })
    .withMessage('Title must be between 5 and 150 characters'),
  body('difficulty')
    .optional()
    .isIn(['Easy', 'Medium', 'Hard'])
    .withMessage('Difficulty must be Easy, Medium, or Hard'),
  body('content')
    .optional()
    .trim()
    .isLength({ min: 20 })
    .withMessage('Content must be at least 20 characters')
];

const prepIdRule = [param('id').isMongoId().withMessage('Invalid prep resource ID')];

module.exports = { createPrepRules, updatePrepRules, prepIdRule };
