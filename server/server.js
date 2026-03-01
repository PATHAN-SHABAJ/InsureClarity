const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
const dotenv = require('dotenv');

dotenv.config();

const authRoutes = require('./routes/auth');
const policyRoutes = require('./routes/policy');
const adminRoutes = require('./routes/admin');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/policies', policyRoutes);
app.use('/api/admin', adminRoutes);

// Health check
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', message: 'InsureClarity API is running' });
});

// Error handling middleware
app.use((err, req, res, next) => {
    console.error('Server Error:', err.message);

    if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({
            success: false,
            message: 'File is too large. Maximum allowed size is 5MB.',
            action: 'Please upload a smaller file.'
        });
    }

    if (err.message && err.message.includes('Only PDF, JPG, and PNG')) {
        return res.status(400).json({
            success: false,
            message: err.message,
            action: 'Please upload a file in PDF, JPG, or PNG format.'
        });
    }

    res.status(500).json({
        success: false,
        message: 'Something went wrong on our end.',
        action: 'Please try again in a few moments. If the problem persists, contact support.'
    });
});

// Connect to MongoDB and start server
const PORT = process.env.PORT || 5000;

async function startServer() {
    let mongoUri = process.env.MONGODB_URI;

    try {
        // Try connecting to the configured MongoDB
        await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 3000 });
        console.log('✅ Connected to MongoDB');
    } catch (err) {
        console.log('⚠️  Could not connect to MongoDB, starting in-memory database...');
        try {
            const { MongoMemoryServer } = require('mongodb-memory-server');
            const mongod = await MongoMemoryServer.create();
            mongoUri = mongod.getUri();
            await mongoose.connect(mongoUri);
            console.log('✅ Connected to MongoDB (in-memory)');
            console.log('⚠️  Note: Data will be lost when the server stops.');

            // Auto-seed admin user for in-memory mode
            const User = require('./models/User');
            const existingAdmin = await User.findOne({ role: 'admin' });
            if (!existingAdmin) {
                const admin = new User({
                    name: 'Admin',
                    email: 'admin@insureclarity.com',
                    password: 'admin123',
                    role: 'admin'
                });
                await admin.save();
                console.log('✅ Admin user created (admin@insureclarity.com / admin123)');
            }
        } catch (memErr) {
            console.error('❌ Could not start in-memory database:', memErr.message);
            process.exit(1);
        }
    }

    app.listen(PORT, () => {
        console.log(`🚀 InsureClarity server running on http://localhost:${PORT}`);
    });
}

startServer();
