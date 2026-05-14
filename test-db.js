const fs = require('fs');
const mongoose = require('mongoose');
const User = require('./backend/models/User');

async function checkUsers() {
    await mongoose.connect('mongodb://127.0.0.1:27017/dailywage');
    const users = await User.find({});
    fs.writeFileSync('users.json', JSON.stringify(users, null, 2));
    mongoose.disconnect();
}
checkUsers();
