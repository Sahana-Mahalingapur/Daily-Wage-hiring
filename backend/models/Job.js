const mongoose = require('mongoose');

const jobSchema = new mongoose.Schema({
    title: { type: String, required: true },
    description: { type: String, required: true },
    location: { type: String, required: true },
    wage: { type: Number, required: true },
    date: { type: Date, required: true },
    status: { 
        type: String, 
        enum: ['Open', 'Assigned', 'Completed', 'Paid'], 
        default: 'Open' 
    },
    employerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    workerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null }
}, { timestamps: true });

module.exports = mongoose.model('Job', jobSchema);