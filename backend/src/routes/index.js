const express = require('express');
const mongoose = require('mongoose');
const authRoutes = require('./authRoutes');
const profileRoutes = require('./profileRoutes');
const driveRoutes = require('./driveRoutes');
const applicationRoutes = require('./applicationRoutes');
const prepRoutes = require('./prepRoutes');
const analyticsRoutes = require('./analyticsRoutes');

const router = express.Router();

router.get('/health', (_req, res) => {
  const dbStateMap = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting'
  };

  res.status(200).json({
    success: true,
    service: 'Campus Placement Helper API',
    status: 'ok',
    database: dbStateMap[mongoose.connection.readyState] || 'unknown',
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString()
  });
});

router.use('/auth', authRoutes);
router.use('/profile', profileRoutes);
router.use('/drives', driveRoutes);
router.use('/applications', applicationRoutes);
router.use('/prep', prepRoutes);
router.use('/analytics', analyticsRoutes);

module.exports = router;
