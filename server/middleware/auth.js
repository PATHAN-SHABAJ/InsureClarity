const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Verify JWT token
const auth = async (req, res, next) => {
    try {
        // Check Authorization header first, then query param (for file downloads in new tab)
        const token = req.header('Authorization')?.replace('Bearer ', '') || req.query.token;

        if (!token) {
            return res.status(401).json({
                success: false,
                message: 'You need to be logged in to access this.',
                action: 'Please log in and try again.'
            });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findById(decoded.id);

        if (!user) {
            return res.status(401).json({
                success: false,
                message: 'Your session is invalid.',
                action: 'Please log in again.'
            });
        }

        req.user = user;
        req.token = token;
        next();
    } catch (error) {
        if (error.name === 'TokenExpiredError') {
            return res.status(401).json({
                success: false,
                message: 'Your session has expired.',
                action: 'Please log in again to continue.'
            });
        }
        res.status(401).json({
            success: false,
            message: 'Authentication failed.',
            action: 'Please log in again.'
        });
    }
};

// Check admin role
const adminAuth = async (req, res, next) => {
    if (req.user.role !== 'admin') {
        return res.status(403).json({
            success: false,
            message: 'You do not have permission to access this area.',
            action: 'This section is only for administrators.'
        });
    }
    next();
};

module.exports = { auth, adminAuth };
