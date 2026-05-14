const Job = require('../models/Job');

// @desc    Create a new job (Employer only)
// @route   POST /api/jobs
exports.createJob = async (req, res) => {
    try {
        const { title, description, location, wage, date, workType, vacancies, preferredGender, preferredAge, requiredExperience, requiredQualification } = req.body;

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
            workType,
            vacancies,
            preferredGender,
            preferredAge,
            requiredExperience,
            requiredQualification,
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
                            .populate('applicants', 'name phone primaryTrade skills gender age experience qualification')
                            .populate('assignedWorkers', 'name phone primaryTrade skills gender age experience qualification')
                            .sort({ createdAt: -1 });
        } else {
            // Workers see Open jobs OR jobs where they are an applicant or assigned worker
            jobs = await Job.find({
                $or: [
                    { status: 'Open' }, 
                    { applicants: req.user._id },
                    { assignedWorkers: req.user._id }
                ]
            }).populate('employerId', 'name phone primaryTrade skills').sort({ createdAt: -1 });
        }
        res.json(jobs);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Worker applies for a job
// @route   PUT /api/jobs/:id/apply
exports.applyJob = async (req, res) => {
    try {
        const job = await Job.findById(req.params.id);
        
        if (!job) return res.status(404).json({ message: 'Job not found' });
        
        if (job.status !== 'Open') {
            return res.status(400).json({ message: 'This job is no longer available for application' });
        }

        if (job.applicants.includes(req.user._id) || job.assignedWorkers.includes(req.user._id)) {
            return res.status(400).json({ message: 'Already applied or assigned' });
        }

        job.applicants.push(req.user._id);
        await job.save();

        res.json(job);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Employer approves worker application
// @route   PUT /api/jobs/:id/approve/:workerId
exports.approveWorker = async (req, res) => {
    try {
        const job = await Job.findById(req.params.id);
        if (!job) return res.status(404).json({ message: 'Job not found' });
        
        if (job.employerId.toString() !== req.user._id.toString()) {
            return res.status(403).json({ message: 'Not authorized' });
        }

        const workerId = req.params.workerId;
        
        // Remove from applicants
        job.applicants = job.applicants.filter(id => id.toString() !== workerId);
        
        // Add to assignedWorkers
        if (!job.assignedWorkers.includes(workerId)) {
            job.assignedWorkers.push(workerId);
        }

        // Check if vacancies filled
        if (job.assignedWorkers.length >= job.vacancies) {
            job.status = 'Assigned';
        }

        await job.save();
        res.json(job);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Employer rejects worker application
// @route   PUT /api/jobs/:id/reject/:workerId
exports.rejectWorker = async (req, res) => {
    try {
        const job = await Job.findById(req.params.id);
        if (!job) return res.status(404).json({ message: 'Job not found' });
        
        if (job.employerId.toString() !== req.user._id.toString()) {
            return res.status(403).json({ message: 'Not authorized' });
        }

        const workerId = req.params.workerId;
        
        // Remove from applicants
        job.applicants = job.applicants.filter(id => id.toString() !== workerId);
        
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

// @desc    Delete a job or withdraw from it
// @route   DELETE /api/jobs/:id
exports.deleteJob = async (req, res) => {
    try {
        const job = await Job.findById(req.params.id);
        
        if (!job) return res.status(404).json({ message: 'Job not found' });
        
        if (req.user.role === 'employer') {
            if (job.employerId.toString() !== req.user._id.toString()) {
                return res.status(403).json({ message: 'Not authorized to delete this job' });
            }
            await Job.findByIdAndDelete(req.params.id);
            return res.json({ message: 'Job deleted successfully' });
        } else if (req.user.role === 'worker') {
            const workerId = req.user._id.toString();
            
            const isApplicant = job.applicants.some(id => id.toString() === workerId);
            const isAssigned = job.assignedWorkers.some(id => id.toString() === workerId);

            if (isApplicant) {
                job.applicants = job.applicants.filter(id => id.toString() !== workerId);
                await job.save();
                return res.json({ message: 'Successfully withdrawn application' });
            } else if (isAssigned) {
                job.assignedWorkers = job.assignedWorkers.filter(id => id.toString() !== workerId);
                if (job.status === 'Assigned') {
                    job.status = 'Open'; // It has a vacancy again
                }
                await job.save();
                return res.json({ message: 'Successfully withdrawn from the job' });
            } else {
                return res.status(400).json({ message: 'You are not assigned to this job' });
            }
        }
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};