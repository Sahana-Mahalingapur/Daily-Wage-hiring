const mongoose = require('mongoose');
const User = require('./backend/models/User');
const jwt = require('jsonwebtoken');
require('dotenv').config({ path: './backend/.env' });

async function testLogin() {
    await mongoose.connect('mongodb://127.0.0.1:27017/dailywage');
    try {
        const email = "mahalingapursahana@gmail.com";
        const password = "pass"; // dummy length 4

        const user = await User.findOne({ email });
        console.log("User found:", user ? "yes" : "no");

        const match = await user.matchPassword(password);
        console.log("Password match:", match);

        const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '30d' });
        console.log("Token generated:", token ? "yes" : "no");

    } catch (e) {
        console.error("Login ERROR details:", e.stack);
    }
    mongoose.disconnect();
}
testLogin();
