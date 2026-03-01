const express = require('express');
const path = require('path');
const fs = require('fs');
const Policy = require('../models/Policy');
const User = require('../models/User');
const { auth, adminAuth } = require('../middleware/auth');
const { extractText } = require('../utils/extractText');
const { generateSummary } = require('../utils/generateSummary');

const router = express.Router();

// All admin routes require authentication + admin role
router.use(auth, adminAuth);

// GET /api/admin/policies - Get all policies (admin view)
router.get('/policies', async (req, res) => {
    try {
        const policies = await Policy.find()
            .populate('user', 'name email')
            .sort({ createdAt: -1 });

        res.json({
            success: true,
            policies
        });
    } catch (error) {
        console.error('Admin fetch policies error:', error);
        res.status(500).json({
            success: false,
            message: 'Could not load policies.',
            action: 'Please refresh and try again.'
        });
    }
});

// GET /api/admin/users - Get all users
router.get('/users', async (req, res) => {
    try {
        const users = await User.find().select('-password').sort({ createdAt: -1 });

        res.json({
            success: true,
            users
        });
    } catch (error) {
        console.error('Admin fetch users error:', error);
        res.status(500).json({
            success: false,
            message: 'Could not load users.',
            action: 'Please refresh and try again.'
        });
    }
});

// GET /api/admin/policies/:id - Get single policy details (admin)
router.get('/policies/:id', async (req, res) => {
    try {
        const policy = await Policy.findById(req.params.id)
            .populate('user', 'name email');

        if (!policy) {
            return res.status(404).json({
                success: false,
                message: 'Policy not found.',
                action: 'It may have been deleted already.'
            });
        }

        res.json({
            success: true,
            policy
        });
    } catch (error) {
        console.error('Admin fetch policy error:', error);
        res.status(500).json({
            success: false,
            message: 'Could not load this policy.',
            action: 'Please try again.'
        });
    }
});

// DELETE /api/admin/policies/:id - Delete a policy
router.delete('/policies/:id', async (req, res) => {
    try {
        const policy = await Policy.findById(req.params.id);

        if (!policy) {
            return res.status(404).json({
                success: false,
                message: 'Policy not found.',
                action: 'It may have already been deleted.'
            });
        }

        // Delete the file from disk
        try {
            if (fs.existsSync(policy.filePath)) {
                fs.unlinkSync(policy.filePath);
            }
        } catch (fileError) {
            console.error('File deletion error:', fileError.message);
        }

        // Delete from database
        await Policy.findByIdAndDelete(req.params.id);

        res.json({
            success: true,
            message: 'Policy has been deleted successfully.',
        });
    } catch (error) {
        console.error('Admin delete policy error:', error);
        res.status(500).json({
            success: false,
            message: 'Could not delete this policy.',
            action: 'Please try again.'
        });
    }
});

// POST /api/admin/policies/:id/regenerate - Regenerate summary
router.post('/policies/:id/regenerate', async (req, res) => {
    try {
        const policy = await Policy.findById(req.params.id);

        if (!policy) {
            return res.status(404).json({
                success: false,
                message: 'Policy not found.',
                action: 'It may have been deleted.'
            });
        }

        // Set to processing
        policy.status = 'processing';
        policy.lastActionTimestamp = new Date();
        policy.lastActionBy = req.user.name || 'admin';
        await policy.save();

        try {
            // Re-extract text
            const extractedText = await extractText(policy.filePath, policy.fileType);
            policy.extractedText = extractedText;

            // Re-generate summary
            const summary = generateSummary(extractedText);
            policy.summary = summary;

            policy.status = 'ready';
            policy.lastActionTimestamp = new Date();
            await policy.save();

            res.json({
                success: true,
                message: 'Summary has been regenerated successfully.',
                policy
            });
        } catch (processError) {
            policy.status = 'failed';
            policy.lastActionTimestamp = new Date();
            await policy.save();

            res.status(500).json({
                success: false,
                message: 'Summary regeneration failed.',
                action: 'The document might be corrupted. Try again or delete and re-upload.'
            });
        }
    } catch (error) {
        console.error('Admin regenerate error:', error);
        res.status(500).json({
            success: false,
            message: 'Could not regenerate the summary.',
            action: 'Please try again.'
        });
    }
});

// GET /api/admin/stats - Get basic stats
router.get('/stats', async (req, res) => {
    try {
        const totalUsers = await User.countDocuments({ role: 'user' });
        const totalPolicies = await Policy.countDocuments();
        const readyPolicies = await Policy.countDocuments({ status: 'ready' });
        const failedPolicies = await Policy.countDocuments({ status: 'failed' });
        const processingPolicies = await Policy.countDocuments({ status: 'processing' });

        res.json({
            success: true,
            stats: {
                totalUsers,
                totalPolicies,
                readyPolicies,
                failedPolicies,
                processingPolicies
            }
        });
    } catch (error) {
        console.error('Admin stats error:', error);
        res.status(500).json({
            success: false,
            message: 'Could not load statistics.'
        });
    }
});

module.exports = router;
