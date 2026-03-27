const Payment = require('../models/Payment');
const Job = require('../models/Job');

// @desc    Process payment for a completed job (Employer only)
// @route   POST /api/payments
exports.processPayment = async (req, res) => {
    try {
        const { jobId, mode } = req.body;

        const job = await Job.findById(jobId);
        if (!job) return res.status(404).json({ message: 'Job not found' });

        // Security checks
        if (job.employerId.toString() !== req.user._id.toString()) {
            return res.status(403).json({ message: 'You are not authorized to pay for this job' });
        }
        if (job.status === 'Paid') {
            return res.status(400).json({ message: 'This job has already been paid for' });
        }
        if (job.status !== 'Completed') {
            return res.status(400).json({ message: 'Job must be marked Completed before payment' });
        }

        // 1. Create the payment record
        const payment = await Payment.create({
            jobId: job._id,
            employerId: req.user._id,
            workerId: job.workerId,
            amount: job.wage,
            mode: mode
        });

        // 2. Update the job status to Paid
        job.status = 'Paid';
        await job.save();

        res.status(201).json(payment);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Get payment history
// @route   GET /api/payments
exports.getPayments = async (req, res) => {
    try {
        let payments;
        // Fetch payments based on who is asking
        if (req.user.role === 'employer') {
            payments = await Payment.find({ employerId: req.user._id })
                .populate('workerId', 'name')
                .populate('jobId', 'title')
                .sort({ paymentDate: -1 });
        } else {
            payments = await Payment.find({ workerId: req.user._id })
                .populate('employerId', 'name')
                .populate('jobId', 'title')
                .sort({ paymentDate: -1 });
        }
        res.json(payments);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};