const express = require('express');
const router = express.Router();
const { createJob, getJobs, acceptJob, completeJob } = require('../controllers/jobController');
const { protect, authorize } = require('../middleware/auth');

router.route('/')
    .post(protect, authorize('employer'), createJob)
    .get(protect, getJobs);

router.put('/:id/accept', protect, authorize('worker'), acceptJob);
router.put('/:id/complete', protect, authorize('employer'), completeJob);

module.exports = router;