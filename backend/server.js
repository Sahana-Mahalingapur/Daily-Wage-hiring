const express = require('express');
const dotenv = require('dotenv');
const cors = require('cors');
const path = require('path');
const connectDB = require('./config/db');

// 1. Load Environment Variables (The Fix)
// This explicitly tells the server to look in the backend folder for your .env file
dotenv.config({ path: path.join(__dirname, '.env') });

// If it's not in the backend folder, check the main root folder just to be safe
if (!process.env.MONGO_URI) {
    dotenv.config({ path: path.join(__dirname, '../.env') });
}

// 2. Connect to the Database
connectDB();

// 3. Initialize Express
const app = express();

// 4. Middleware
app.use(cors());
app.use(express.json());

// 5. Import Routes
const authRoutes = require('./routes/authRoutes');
const jobRoutes = require('./routes/jobRoutes');
const paymentRoutes = require('./routes/paymentRoutes');

// 6. Connect API Routes
app.use('/api/auth', authRoutes);
app.use('/api/jobs', jobRoutes);
app.use('/api/payments', paymentRoutes);

// 7. Serve Static Frontend Files 
app.use(express.static(path.join(__dirname, '../frontend')));

// 8. Fallback Route
app.get(/(.*)/, (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend/index.html'));
});

// 9. Start the Server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});