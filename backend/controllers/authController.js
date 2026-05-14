const User = require('../models/User');
const jwt = require('jsonwebtoken');

// Helper function to generate JWT token
const generateToken = (id) => {
    return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '30d' });
};

// @desc    Register a new user
// @route   POST /api/auth/register
exports.registerUser = async (req, res) => {
    try {
        const { name, email, password, role, phone, primaryTrade, skills, expectedWage, language, gender, age, experience, qualification } = req.body;

        // 1. Check if user already exists
        const userExists = await User.findOne({ email });
        if (userExists) {
            return res.status(400).json({ message: 'User already exists with this email' });
        }

        // 2. Create the user
        const user = await User.create({
            name,
            email,
            password,
            role,
            phone,
            primaryTrade: role === 'worker' ? primaryTrade : undefined,
            skills: role === 'worker' ? skills : undefined,
            expectedWage: role === 'worker' ? expectedWage : undefined,
            language: role === 'worker' ? (language || 'en') : 'en',
            gender: role === 'worker' ? gender : undefined,
            age: role === 'worker' ? age : undefined,
            experience: role === 'worker' ? experience : undefined,
            qualification: role === 'worker' ? qualification : undefined
        });

        // 3. Send back user data with token
        res.status(201).json({
            _id: user._id,
            name: user.name,
            email: user.email,
            role: user.role,
            language: user.language,
            token: generateToken(user._id)
        });
    } catch (error) {
        console.error("Register Error: ", error);
        res.status(500).json({ message: 'Server error during registration' });
    }
};

// @desc    Authenticate a user
// @route   POST /api/auth/login
exports.loginUser = async (req, res) => {
    try {
        const { email, password } = req.body;

        // 1. Find user by email
        const user = await User.findOne({ email });

        // 2. Check if user exists AND password matches
        if (user && (await user.matchPassword(password))) {
            res.json({
                _id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                language: user.language,
                token: generateToken(user._id)
            });
        } else {
            res.status(401).json({ message: 'Invalid email or password' });
        }
    } catch (error) {
        console.error("Login Error: ", error);
        res.status(500).json({ message: 'Server error during login: ' + error.message + ' ' + error.stack });
    }
};