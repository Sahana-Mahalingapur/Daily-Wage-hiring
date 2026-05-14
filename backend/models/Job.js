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
    workType: { type: String, enum: ['Work from home', 'Office', 'Field job'], default: 'Field job' },
    vacancies: { type: Number, default: 1 },
    preferredGender: { type: String, enum: ['Any', 'Male', 'Female', 'Other'], default: 'Any' },
    preferredAge: { type: String }, // e.g., "18-30" or "25+"
    requiredExperience: { type: Number, default: 0 }, // in years
    requiredQualification: { type: String },
    employerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    applicants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    assignedWorkers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }]
}, { timestamps: true });

module.exports = mongoose.model('Job', jobSchema);