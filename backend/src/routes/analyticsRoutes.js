const express = require('express');
const { getPlacementOverview } = require('../controllers/analyticsController');
const { protect, authorize } = require('../middlewares/auth');

const router = express.Router();

router.get('/overview', protect, authorize('admin'), getPlacementOverview);

module.exports = router;
