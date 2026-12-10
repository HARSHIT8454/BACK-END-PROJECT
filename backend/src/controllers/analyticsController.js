const { User } = require('../models/User');
const Drive = require('../models/Drive');
const { Application } = require('../models/Application');
const PrepResource = require('../models/PrepResource');
const asyncHandler = require('../utils/asyncHandler');

const getPlacementOverview = asyncHandler(async (_req, res) => {
  const [
    totalStudents,
    placedStudents,
    totalDrives,
    openDrives,
    totalApplications,
    totalPrepPosts,
    ctcStats,
    applicationsByStatus,
    branchWiseStats,
    topDrives
  ] = await Promise.all([
    User.countDocuments({ role: 'student' }),
    User.countDocuments({ role: 'student', isPlaced: true }),
    Drive.countDocuments(),
    Drive.countDocuments({ status: 'open' }),
    Application.countDocuments(),
    PrepResource.countDocuments(),
    Drive.aggregate([
      {
        $group: {
          _id: null,
          avgCtcLpa: { $avg: '$ctcLpa' },
          highestCtcLpa: { $max: '$ctcLpa' }
        }
      }
    ]),
    Application.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } }
    ]),
    User.aggregate([
      { $match: { role: 'student' } },
      {
        $group: {
          _id: '$branch',
          totalStudents: { $sum: 1 },
          placedStudents: {
            $sum: { $cond: [{ $eq: ['$isPlaced', true] }, 1, 0] }
          },
          avgCgpa: { $avg: '$cgpa' }
        }
      },
      { $sort: { totalStudents: -1 } }
    ]),
    Application.aggregate([
      {
        $group: {
          _id: '$drive',
          applicantCount: { $sum: 1 },
          selectedCount: {
            $sum: { $cond: [{ $eq: ['$status', 'Selected'] }, 1, 0] }
          }
        }
      },
      { $sort: { applicantCount: -1 } },
      { $limit: 5 },
      {
        $lookup: {
          from: 'drives',
          localField: '_id',
          foreignField: '_id',
          as: 'driveInfo'
        }
      },
      { $unwind: '$driveInfo' },
      {
        $project: {
          _id: 1,
          companyName: '$driveInfo.companyName',
          role: '$driveInfo.role',
          ctcLpa: '$driveInfo.ctcLpa',
          applicantCount: 1,
          selectedCount: 1
        }
      }
    ])
  ]);

  const placementRate =
    totalStudents > 0 ? Number(((placedStudents / totalStudents) * 100).toFixed(1)) : 0;

  res.status(200).json({
    success: true,
    data: {
      summary: {
        totalStudents,
        placedStudents,
        placementRate,
        totalDrives,
        openDrives,
        totalApplications,
        totalPrepPosts,
        avgCtcLpa: ctcStats[0]?.avgCtcLpa ? Number(ctcStats[0].avgCtcLpa.toFixed(2)) : 0,
        highestCtcLpa: ctcStats[0]?.highestCtcLpa || 0
      },
      applicationsByStatus: applicationsByStatus.map((item) => ({
        status: item._id,
        count: item.count
      })),
      branchWiseStats: branchWiseStats.map((item) => ({
        branch: item._id,
        totalStudents: item.totalStudents,
        placedStudents: item.placedStudents,
        avgCgpa: Number((item.avgCgpa || 0).toFixed(2))
      })),
      topDrives
    }
  });
});

module.exports = { getPlacementOverview };
