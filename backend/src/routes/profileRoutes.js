const express = require('express');
const { param } = require('express-validator');
const {
  uploadResume,
  downloadResume,
  deleteResume
} = require('../controllers/profileController');
const { protect } = require('../middlewares/auth');
const { uploadResume: multerResume } = require('../middlewares/upload');
const validate = require('../middlewares/validate');

const router = express.Router();

router.post('/resume', protect, multerResume.single('resume'), uploadResume);
router.get('/resume', protect, downloadResume);
router.get(
  '/resume/:userId',
  protect,
  [param('userId').isMongoId().withMessage('Invalid user ID')],
  validate,
  downloadResume
);
router.delete('/resume', protect, deleteResume);

module.exports = router;
