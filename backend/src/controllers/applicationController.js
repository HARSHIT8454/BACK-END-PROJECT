const Drive = require('../models/Drive');
const { Application } = require('../models/Application');
const { User } = require('../models/User');
const { evaluateStudentEligibility } = require('./driveController');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const applyToDrive = asyncHandler(async (req, res) => {
  const { driveId, coverNote } = req.body;

  const drive = await Drive.findById(driveId);
  if (!drive) {
    throw new ApiError(404, 'Placement drive not found.');
  }

  if (drive.status !== 'open') {
    throw new ApiError(400, `Applications are closed for this drive (status: ${drive.status}).`);
  }

  if (new Date(drive.deadline) < new Date()) {
    throw new ApiError(400, 'The application deadline for this drive has passed.');
  }

  if (!req.user.resume?.path) {
    throw new ApiError(400, 'Please upload your PDF resume in your profile before applying.');
  }

  const eligibility = evaluateStudentEligibility(req.user, drive);
  if (!eligibility.eligible) {
    throw new ApiError(400, 'You do not meet the eligibility criteria for this drive.', eligibility.reasons);
  }

  const existing = await Application.findOne({ drive: drive._id, student: req.user._id });
  if (existing) {
    throw new ApiError(409, 'You have already applied to this placement drive.');
  }

  const application = await Application.create({
    drive: drive._id,
    student: req.user._id,
    coverNote: coverNote || '',
    resumeSnapshot: {
      filename: req.user.resume.filename,
      originalName: req.user.resume.originalName,
      path: req.user.resume.path
    },
    statusHistory: [
      {
        status: 'Applied',
        updatedAt: new Date(),
        note: 'Application submitted by student'
      }
    ]
  });

  const populated = await application.populate('drive', 'companyName role jobType ctcLpa location deadline status');

  res.status(201).json({
    success: true,
    message: 'Application submitted successfully',
    data: { application: populated }
  });
});

const getMyApplications = asyncHandler(async (req, res) => {
  const { status } = req.query;
  const query = { student: req.user._id };
  if (status) query.status = status;

  const applications = await Application.find(query)
    .sort('-createdAt')
    .populate('drive', 'companyName role jobType ctcLpa location deadline driveDate status');

  res.status(200).json({
    success: true,
    data: { applications }
  });
});

const withdrawApplication = asyncHandler(async (req, res) => {
  const application = await Application.findById(req.params.id);
  if (!application) {
    throw new ApiError(404, 'Application not found.');
  }

  if (application.student.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'You can only withdraw your own application.');
  }

  if (['Selected', 'Rejected', 'Withdrawn'].includes(application.status)) {
    throw new ApiError(400, `Cannot withdraw an application that is already ${application.status}.`);
  }

  application.status = 'Withdrawn';
  application.statusHistory.push({
    status: 'Withdrawn',
    updatedAt: new Date(),
    note: 'Withdrawn by student'
  });

  await application.save();

  res.status(200).json({
    success: true,
    message: 'Application withdrawn successfully',
    data: { application }
  });
});

const getDriveApplications = asyncHandler(async (req, res) => {
  const { driveId } = req.params;
  const { status } = req.query;

  const drive = await Drive.findById(driveId);
  if (!drive) {
    throw new ApiError(404, 'Placement drive not found.');
  }

  const query = { drive: driveId };
  if (status) query.status = status;

  const applications = await Application.find(query)
    .sort('-createdAt')
    .populate('student', 'name email rollNumber branch batchYear cgpa activeBacklogs skills resume isPlaced placedCompany');

  res.status(200).json({
    success: true,
    data: { drive, applications }
  });
});

const updateApplicationStatus = asyncHandler(async (req, res) => {
  const { status, adminRemarks, interviewSchedule } = req.body;

  const application = await Application.findById(req.params.id).populate('drive', 'companyName role');
  if (!application) {
    throw new ApiError(404, 'Application not found.');
  }

  if (application.status === 'Withdrawn') {
    throw new ApiError(400, 'Cannot update status of a withdrawn application.');
  }

  application.status = status;
  if (adminRemarks !== undefined) {
    application.adminRemarks = adminRemarks;
  }
  if (interviewSchedule) {
    application.interviewSchedule = {
      roundName: interviewSchedule.roundName || application.interviewSchedule?.roundName || '',
      dateTime: interviewSchedule.dateTime || application.interviewSchedule?.dateTime,
      venueOrLink: interviewSchedule.venueOrLink || application.interviewSchedule?.venueOrLink || '',
      notes: interviewSchedule.notes || application.interviewSchedule?.notes || ''
    };
  }

  application.statusHistory.push({
    status,
    updatedAt: new Date(),
    note: adminRemarks || `Status updated to ${status}`
  });

  await application.save();

  if (status === 'Selected') {
    await User.findByIdAndUpdate(application.student, {
      isPlaced: true,
      placedCompany: application.drive?.companyName || ''
    });
  }

  const populated = await application.populate(
    'student',
    'name email rollNumber branch batchYear cgpa activeBacklogs isPlaced placedCompany'
  );

  res.status(200).json({
    success: true,
    message: `Application status updated to ${status}`,
    data: { application: populated }
  });
});

module.exports = {
  applyToDrive,
  getMyApplications,
  withdrawApplication,
  getDriveApplications,
  updateApplicationStatus
};
