const express = require('express');
const {
  register,
  login,
  getMe,
  updateProfile,
  changePassword
} = require('../controllers/authController');
const { protect } = require('../middlewares/auth');
const validate = require('../middlewares/validate');
const {
  registerRules,
  loginRules,
  updateProfileRules,
  changePasswordRules
} = require('../validators/authValidator');

const router = express.Router();

router.post('/register', registerRules, validate, register);
router.post('/login', loginRules, validate, login);
router.get('/me', protect, getMe);
router.patch('/profile', protect, updateProfileRules, validate, updateProfile);
router.patch('/change-password', protect, changePasswordRules, validate, changePassword);

module.exports = router;
