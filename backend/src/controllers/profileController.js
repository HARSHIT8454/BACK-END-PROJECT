const fs = require('fs');
const path = require('path');
const { User } = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { safeDeleteFile } = require('../utils/fileHelper');

const uploadResume = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new ApiError(400, 'Please attach a PDF resume file under the "resume" field.');
  }

  const user = await User.findById(req.user._id);
  const previousPath = user.resume?.path;

  user.resume = {
    filename: req.file.filename,
    originalName: req.file.originalname,
    mimeType: req.file.mimetype,
    size: req.file.size,
    path: req.file.path,
    uploadedAt: new Date()
  };

  await user.save();

  if (previousPath && previousPath !== req.file.path) {
    safeDeleteFile(previousPath);
  }

  res.status(200).json({
    success: true,
    message: 'Resume uploaded successfully',
    data: {
      resume: {
        filename: user.resume.filename,
        originalName: user.resume.originalName,
        size: user.resume.size,
        uploadedAt: user.resume.uploadedAt
      }
    }
  });
});

const downloadResume = asyncHandler(async (req, res) => {
  const targetUserId = req.params.userId || req.user._id.toString();

  if (req.user.role !== 'admin' && req.user._id.toString() !== targetUserId) {
    throw new ApiError(403, 'You are not authorized to access this resume.');
  }

  const targetUser = await User.findById(targetUserId);
  if (!targetUser || !targetUser.resume?.path) {
    throw new ApiError(404, 'Resume not found for this user.');
  }

  const resolvedPath = path.resolve(targetUser.resume.path);
  if (!fs.existsSync(resolvedPath)) {
    throw new ApiError(404, 'Resume file is missing from server storage.');
  }

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader(
    'Content-Disposition',
    `inline; filename="${targetUser.resume.originalName || 'resume.pdf'}"`
  );
  res.sendFile(resolvedPath);
});

const deleteResume = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!user.resume?.path) {
    throw new ApiError(404, 'No resume is currently uploaded.');
  }

  const fileToDelete = user.resume.path;
  user.resume = null;
  await user.save();
  safeDeleteFile(fileToDelete);

  res.status(200).json({
    success: true,
    message: 'Resume removed successfully'
  });
});

module.exports = { uploadResume, downloadResume, deleteResume };
