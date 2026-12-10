const PrepResource = require('../models/PrepResource');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const getPrepResources = asyncHandler(async (req, res) => {
  const { search, companyName, difficulty, roundType, page = 1, limit = 12 } = req.query;

  const query = {};
  if (search) {
    const regex = new RegExp(search.trim(), 'i');
    query.$or = [{ title: regex }, { companyName: regex }, { role: regex }, { tags: regex }];
  }
  if (companyName) {
    query.companyName = new RegExp(companyName.trim(), 'i');
  }
  if (difficulty) query.difficulty = difficulty;
  if (roundType) query.roundType = roundType;

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 12));
  const skip = (pageNum - 1) * limitNum;

  const [resources, total] = await Promise.all([
    PrepResource.find(query)
      .sort('-createdAt')
      .skip(skip)
      .limit(limitNum)
      .populate('author', 'name branch batchYear role'),
    PrepResource.countDocuments(query)
  ]);

  res.status(200).json({
    success: true,
    data: {
      resources,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum)
      }
    }
  });
});

const getPrepResourceById = asyncHandler(async (req, res) => {
  const resource = await PrepResource.findById(req.params.id).populate(
    'author',
    'name branch batchYear role'
  );
  if (!resource) {
    throw new ApiError(404, 'Prep resource not found.');
  }

  res.status(200).json({
    success: true,
    data: { resource }
  });
});

const createPrepResource = asyncHandler(async (req, res) => {
  const resource = await PrepResource.create({
    title: req.body.title,
    companyName: req.body.companyName,
    role: req.body.role,
    difficulty: req.body.difficulty || 'Medium',
    roundType: req.body.roundType || 'Complete Experience',
    content: req.body.content,
    tips: req.body.tips || [],
    tags: req.body.tags || [],
    author: req.user._id
  });

  const populated = await resource.populate('author', 'name branch batchYear role');

  res.status(201).json({
    success: true,
    message: 'Interview experience published successfully',
    data: { resource: populated }
  });
});

const updatePrepResource = asyncHandler(async (req, res) => {
  const resource = await PrepResource.findById(req.params.id);
  if (!resource) {
    throw new ApiError(404, 'Prep resource not found.');
  }

  const isOwner = resource.author.toString() === req.user._id.toString();
  if (!isOwner && req.user.role !== 'admin') {
    throw new ApiError(403, 'You can only update your own interview experiences.');
  }

  const allowedFields = ['title', 'companyName', 'role', 'difficulty', 'roundType', 'content', 'tips', 'tags'];
  for (const field of allowedFields) {
    if (req.body[field] !== undefined) {
      resource[field] = req.body[field];
    }
  }

  await resource.save();
  const populated = await resource.populate('author', 'name branch batchYear role');

  res.status(200).json({
    success: true,
    message: 'Prep resource updated successfully',
    data: { resource: populated }
  });
});

const deletePrepResource = asyncHandler(async (req, res) => {
  const resource = await PrepResource.findById(req.params.id);
  if (!resource) {
    throw new ApiError(404, 'Prep resource not found.');
  }

  const isOwner = resource.author.toString() === req.user._id.toString();
  if (!isOwner && req.user.role !== 'admin') {
    throw new ApiError(403, 'You can only delete your own interview experiences.');
  }

  await resource.deleteOne();

  res.status(200).json({
    success: true,
    message: 'Prep resource deleted successfully'
  });
});

const toggleUpvote = asyncHandler(async (req, res) => {
  const resource = await PrepResource.findById(req.params.id);
  if (!resource) {
    throw new ApiError(404, 'Prep resource not found.');
  }

  const userId = req.user._id.toString();
  const existingIndex = resource.upvotes.findIndex((id) => id.toString() === userId);

  if (existingIndex === -1) {
    resource.upvotes.push(req.user._id);
  } else {
    resource.upvotes.splice(existingIndex, 1);
  }

  await resource.save();

  res.status(200).json({
    success: true,
    message: existingIndex === -1 ? 'Upvoted resource' : 'Removed upvote',
    data: {
      upvoteCount: resource.upvotes.length,
      upvoted: existingIndex === -1
    }
  });
});

module.exports = {
  getPrepResources,
  getPrepResourceById,
  createPrepResource,
  updatePrepResource,
  deletePrepResource,
  toggleUpvote
};
