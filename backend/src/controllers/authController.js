const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { User } = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const signToken = (user) =>
  jwt.sign({ id: user._id, role: user.role }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn
  });

const register = asyncHandler(async (req, res) => {
  const {
    name,
    email,
    password,
    role,
    rollNumber,
    branch,
    batchYear,
    cgpa,
    activeBacklogs,
    phone,
    skills
  } = req.body;

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists.');
  }

  const user = await User.create({
    name,
    email,
    password,
    role: role || 'student',
    rollNumber: rollNumber || undefined,
    branch: branch || 'CSE',
    batchYear: batchYear || 2026,
    cgpa: cgpa ?? 0,
    activeBacklogs: activeBacklogs ?? 0,
    phone: phone || '',
    skills: Array.isArray(skills) ? skills : []
  });

  const token = signToken(user);

  res.status(201).json({
    success: true,
    message: 'User registered successfully',
    data: { token, user }
  });
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
  if (!user || !(await user.comparePassword(password))) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  const token = signToken(user);
  const safeUser = user.toJSON();

  res.status(200).json({
    success: true,
    message: 'Login successful',
    data: { token, user: safeUser }
  });
});

const getMe = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    data: { user: req.user }
  });
});

const updateProfile = asyncHandler(async (req, res) => {
  const allowedFields = [
    'name',
    'rollNumber',
    'branch',
    'batchYear',
    'cgpa',
    'activeBacklogs',
    'phone',
    'skills',
    'linkedinUrl',
    'githubUrl'
  ];

  const updates = {};
  for (const field of allowedFields) {
    if (req.body[field] !== undefined) {
      updates[field] = req.body[field];
    }
  }

  const updatedUser = await User.findByIdAndUpdate(req.user._id, updates, {
    new: true,
    runValidators: true
  });

  res.status(200).json({
    success: true,
    message: 'Profile updated successfully',
    data: { user: updatedUser }
  });
});

const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  const user = await User.findById(req.user._id).select('+password');
  if (!(await user.comparePassword(currentPassword))) {
    throw new ApiError(401, 'Current password is incorrect.');
  }

  user.password = newPassword;
  await user.save();

  res.status(200).json({
    success: true,
    message: 'Password updated successfully'
  });
});

module.exports = { register, login, getMe, updateProfile, changePassword };
