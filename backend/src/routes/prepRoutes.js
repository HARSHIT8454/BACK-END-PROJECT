const express = require('express');
const {
  getPrepResources,
  getPrepResourceById,
  createPrepResource,
  updatePrepResource,
  deletePrepResource,
  toggleUpvote
} = require('../controllers/prepController');
const { protect } = require('../middlewares/auth');
const validate = require('../middlewares/validate');
const {
  createPrepRules,
  updatePrepRules,
  prepIdRule
} = require('../validators/prepValidator');

const router = express.Router();

router.get('/', getPrepResources);
router.get('/:id', prepIdRule, validate, getPrepResourceById);
router.post('/', protect, createPrepRules, validate, createPrepResource);
router.patch('/:id', protect, updatePrepRules, validate, updatePrepResource);
router.delete('/:id', protect, prepIdRule, validate, deletePrepResource);
router.post('/:id/upvote', protect, prepIdRule, validate, toggleUpvote);

module.exports = router;
