const fs = require('fs');
const path = require('path');
const Drive = require('../models/Drive');
const { Application } = require('../models/Application');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { safeDeleteFile } = require('../utils/fileHelper');

const parseJsonOrArray = (val, fallback) => {
  if (val === undefined || val === null || val === '') return fallback;
  if (typeof val === 'object') return val;
  try {
    return JSON.parse(val);
  } catch {
    if (typeof val === 'string') {
      return val
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    }
    return fallback;
  }
};

const evaluateStudentEligibility = (student, drive) => {
  const reasons = [];
  const elig = drive.eligibility || {};

  if ((student.cgpa ?? 0) < (elig.minCgpa ?? 0)) {
    reasons.push(`Minimum CGPA required is ${elig.minCgpa} (yours: ${student.cgpa})`);
  }
  if ((student.activeBacklogs ?? 0) > (elig.maxBacklogs ?? 0)) {
    reasons.push(
      `Max active backlogs allowed is ${elig.maxBacklogs} (yours: ${student.activeBacklogs})`
    );
  }
  if (
    Array.isArray(elig.allowedBranches) &&
    elig.allowedBranches.length > 0 &&
    !elig.allowedBranches.includes(student.branch)
  ) {
    reasons.push(`Branch ${student.branch} is not in allowed branches (${elig.allowedBranches.join(', ')})`);
  }
  if (
    Array.isArray(elig.allowedBatches) &&
    elig.allowedBatches.length > 0 &&
    !elig.allowedBatches.includes(student.batchYear)
  ) {
    reasons.push(`Batch ${student.batchYear} is not eligible`);
  }

  return { eligible: reasons.length === 0, reasons };
};

const getDrives = asyncHandler(async (req, res) => {
  const {
    search,
    jobType,
    status,
    branch,
    minCtc,
    eligibleOnly,
    page = 1,
    limit = 12,
    sort = '-createdAt'
  } = req.query;

  const query = {};
  if (search) {
    const regex = new RegExp(search.trim(), 'i');
    query.$or = [{ companyName: regex }, { role: regex }, { location: regex }];
  }
  if (jobType) query.jobType = jobType;
  if (status) query.status = status;
  if (branch) query['eligibility.allowedBranches'] = branch;
  if (minCtc !== undefined && minCtc !== '') {
    query.ctcLpa = { $gte: Number(minCtc) };
  }

  if (eligibleOnly === 'true' && req.user?.role === 'student') {
    query.status = 'open';
    query.deadline = { $gte: new Date() };
    query['eligibility.minCgpa'] = { $lte: req.user.cgpa ?? 0 };
    query['eligibility.maxBacklogs'] = { $gte: req.user.activeBacklogs ?? 0 };
    query['eligibility.allowedBranches'] = req.user.branch;
  }

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 12));
  const skip = (pageNum - 1) * limitNum;

  const [drives, total] = await Promise.all([
    Drive.find(query)
      .sort(sort)
      .skip(skip)
      .limit(limitNum)
      .populate('createdBy', 'name email'),
    Drive.countDocuments(query)
  ]);

  let appliedDriveIds = new Set();
  if (req.user?.role === 'student' && drives.length > 0) {
    const apps = await Application.find({
      student: req.user._id,
      drive: { $in: drives.map((d) => d._id) }
    }).select('drive status');
    appliedDriveIds = new Map(apps.map((a) => [a.drive.toString(), a.status]));
  }

  const enriched = drives.map((drive) => {
    const obj = drive.toJSON();
    if (req.user?.role === 'student') {
      obj.eligibilityCheck = evaluateStudentEligibility(req.user, drive);
      obj.applicationStatus = appliedDriveIds.get(drive._id.toString()) || null;
      obj.hasApplied = appliedDriveIds.has(drive._id.toString());
    }
    return obj;
  });

  res.status(200).json({
    success: true,
    data: {
      drives: enriched,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum)
      }
    }
  });
});

const getDriveById = asyncHandler(async (req, res) => {
  const drive = await Drive.findById(req.params.id).populate('createdBy', 'name email');
  if (!drive) {
    throw new ApiError(404, 'Placement drive not found.');
  }

  const data = drive.toJSON();
  if (req.user?.role === 'student') {
    data.eligibilityCheck = evaluateStudentEligibility(req.user, drive);
    const existingApp = await Application.findOne({
      drive: drive._id,
      student: req.user._id
    }).select('status createdAt');
    data.hasApplied = Boolean(existingApp);
    data.applicationStatus = existingApp?.status || null;
  }

  res.status(200).json({
    success: true,
    data: { drive: data }
  });
});

const createDrive = asyncHandler(async (req, res) => {
  const parsedEligibility = parseJsonOrArray(req.body.eligibility, {});
  const parsedRounds = parseJsonOrArray(req.body.selectionRounds, undefined);

  const eligibility = {
    minCgpa: Number(parsedEligibility.minCgpa ?? req.body.minCgpa ?? 0),
    maxBacklogs: Number(parsedEligibility.maxBacklogs ?? req.body.maxBacklogs ?? 0),
    allowedBranches: parseJsonOrArray(
      parsedEligibility.allowedBranches ?? req.body.allowedBranches,
      ['CSE', 'IT', 'ECE', 'AIDS']
    ),
    allowedBatches: parseJsonOrArray(
      parsedEligibility.allowedBatches ?? req.body.allowedBatches,
      [2026]
    ).map(Number)
  };

  const payload = {
    companyName: req.body.companyName,
    role: req.body.role,
    jobType: req.body.jobType || 'Full-Time',
    location: req.body.location,
    ctcLpa: Number(req.body.ctcLpa),
    stipendPerMonth: Number(req.body.stipendPerMonth || 0),
    description: req.body.description,
    eligibility,
    ...(parsedRounds ? { selectionRounds: parsedRounds } : {}),
    deadline: req.body.deadline,
    driveDate: req.body.driveDate || undefined,
    status: req.body.status || 'open',
    createdBy: req.user._id
  };

  if (req.file) {
    payload.jdFile = {
      filename: req.file.filename,
      originalName: req.file.originalname,
      mimeType: req.file.mimetype,
      size: req.file.size,
      path: req.file.path,
      uploadedAt: new Date()
    };
  }

  const drive = await Drive.create(payload);

  res.status(201).json({
    success: true,
    message: 'Placement drive created successfully',
    data: { drive }
  });
});

const updateDrive = asyncHandler(async (req, res) => {
  const drive = await Drive.findById(req.params.id);
  if (!drive) {
    if (req.file?.path) safeDeleteFile(req.file.path);
    throw new ApiError(404, 'Placement drive not found.');
  }

  const updatableFields = [
    'companyName',
    'role',
    'jobType',
    'location',
    'ctcLpa',
    'stipendPerMonth',
    'description',
    'deadline',
    'driveDate',
    'status'
  ];

  for (const field of updatableFields) {
    if (req.body[field] !== undefined) {
      drive[field] = req.body[field];
    }
  }

  if (req.body.eligibility !== undefined) {
    const parsed = parseJsonOrArray(req.body.eligibility, {});
    drive.eligibility = {
      minCgpa: parsed.minCgpa ?? drive.eligibility.minCgpa,
      maxBacklogs: parsed.maxBacklogs ?? drive.eligibility.maxBacklogs,
      allowedBranches: parsed.allowedBranches ?? drive.eligibility.allowedBranches,
      allowedBatches: parsed.allowedBatches ?? drive.eligibility.allowedBatches
    };
  }

  if (req.body.selectionRounds !== undefined) {
    drive.selectionRounds = parseJsonOrArray(req.body.selectionRounds, drive.selectionRounds);
  }

  if (req.file) {
    const oldJdPath = drive.jdFile?.path;
    drive.jdFile = {
      filename: req.file.filename,
      originalName: req.file.originalname,
      mimeType: req.file.mimetype,
      size: req.file.size,
      path: req.file.path,
      uploadedAt: new Date()
    };
    if (oldJdPath && oldJdPath !== req.file.path) {
      safeDeleteFile(oldJdPath);
    }
  }

  await drive.save();

  res.status(200).json({
    success: true,
    message: 'Placement drive updated successfully',
    data: { drive }
  });
});

const deleteDrive = asyncHandler(async (req, res) => {
  const drive = await Drive.findById(req.params.id);
  if (!drive) {
    throw new ApiError(404, 'Placement drive not found.');
  }

  if (drive.jdFile?.path) {
    safeDeleteFile(drive.jdFile.path);
  }

  await Application.deleteMany({ drive: drive._id });
  await drive.deleteOne();

  res.status(200).json({
    success: true,
    message: 'Placement drive and associated applications deleted successfully'
  });
});

const downloadJd = asyncHandler(async (req, res) => {
  const drive = await Drive.findById(req.params.id);
  if (!drive || !drive.jdFile?.path) {
    throw new ApiError(404, 'Job Description PDF not found for this drive.');
  }

  const resolvedPath = path.resolve(drive.jdFile.path);
  if (!fs.existsSync(resolvedPath)) {
    throw new ApiError(404, 'JD file is missing from server storage.');
  }

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader(
    'Content-Disposition',
    `inline; filename="${drive.jdFile.originalName || 'job-description.pdf'}"`
  );
  res.sendFile(resolvedPath);
});

module.exports = {
  evaluateStudentEligibility,
  getDrives,
  getDriveById,
  createDrive,
  updateDrive,
  deleteDrive,
  downloadJd
};
