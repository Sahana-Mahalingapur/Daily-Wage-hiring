const Job = require('../models/Job');

// @desc    Create a new job (Employer only)
// @route   POST /api/jobs
exports.createJob = async (req, res) => {
    try {
        const { title, description, location, wage, date } = req.body;

        // Basic validation
        if (new Date(date) < new Date().setHours(0,0,0,0)) {
            return res.status(400).json({ message: 'Job date cannot be in the past' });
        }
        if (wage <= 0) {
            return res.status(400).json({ message: 'Wage must be greater than zero' });
        }

        const job = await Job.create({
            title, 
            description, 
            location, 
            wage, 
            date,
            employerId: req.user._id // Pulled from the auth middleware
        });
        
        res.status(201).json(job);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Get jobs based on role
// @route   GET /api/jobs
exports.getJobs = async (req, res) => {
    try {
        let jobs;
        if (req.user.role === 'employer') {
            // Employers only see jobs they created
            jobs = await Job.find({ employerId: req.user._id })
                            .populate('workerId', 'name phone')
                            .sort({ createdAt: -1 });
        } else {
            // Workers see Open jobs OR jobs specifically assigned to them
            jobs = await Job.find({
                $or: [{ status: 'Open' }, { workerId: req.user._id }]
            }).populate('employerId', 'name phone').sort({ createdAt: -1 });
        }
        res.json(jobs);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Worker accepts a job
// @route   PUT /api/jobs/:id/accept
exports.acceptJob = async (req, res) => {
    try {
        const job = await Job.findById(req.params.id);
        
        if (!job) return res.status(404).json({ message: 'Job not found' });
        
        if (job.status !== 'Open') {
            return res.status(400).json({ message: 'This job is no longer available' });
        }

        job.workerId = req.user._id;
        job.status = 'Assigned';
        await job.save();

        res.json(job);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Employer marks job as completed
// @route   PUT /api/jobs/:id/complete
exports.completeJob = async (req, res) => {
    try {
        const job = await Job.findById(req.params.id);
        
        if (!job) return res.status(404).json({ message: 'Job not found' });
        
        // Ensure the person completing the job is the one who posted it
        // .toString() is critical here to compare MongoDB ObjectIDs properly
        if (job.employerId.toString() !== req.user._id.toString()) {
            return res.status(403).json({ message: 'You are not authorized to update this job' });
        }

        if (job.status !== 'Assigned') {
            return res.status(400).json({ message: 'Only assigned jobs can be marked as completed' });
        }

        job.status = 'Completed';
        await job.save();
        
        res.json(job);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};