const express = require('express');
const router = express.Router();
const { createJob, getJobs, applyJob, completeJob, deleteJob, approveWorker, rejectWorker } = require('../controllers/jobController');
const { protect, authorize } = require('../middleware/auth');

router.route('/')
    .post(protect, authorize('employer'), createJob)
    .get(protect, getJobs);

router.put('/:id/apply', protect, authorize('worker'), applyJob);
router.put('/:id/approve/:workerId', protect, authorize('employer'), approveWorker);
router.put('/:id/reject/:workerId', protect, authorize('employer'), rejectWorker);
router.put('/:id/complete', protect, authorize('employer'), completeJob);
router.delete('/:id', protect, deleteJob);

module.exports = router;