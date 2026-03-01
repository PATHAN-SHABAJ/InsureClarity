const express = require('express');
const path = require('path');
const fs = require('fs');
const Policy = require('../models/Policy');
const { auth } = require('../middleware/auth');
const upload = require('../middleware/upload');
const { extractText } = require('../utils/extractText');
const { generateSummary } = require('../utils/generateSummary');

const router = express.Router();

// POST /api/policies/upload - Upload policy document
router.post('/upload', auth, upload.single('document'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: 'No file was uploaded.',
                action: 'Please select a PDF, JPG, or PNG file (max 5MB) and try again.'
            });
        }

        const fileExt = path.extname(req.file.originalname).toLowerCase().replace('.', '');
        const policyType = req.body.policyType || 'life'; // 'life' | 'vehicle' | 'health'

        // Create policy record
        const policy = new Policy({
            user: req.user._id,
            fileName: req.file.filename,
            originalName: req.file.originalname,
            fileType: fileExt,
            fileSize: req.file.size,
            filePath: req.file.path,
            policyType,
            status: 'uploaded'
        });

        await policy.save();

        // Start processing asynchronously
        processPolicy(policy._id, policyType);

        res.status(201).json({
            success: true,
            message: 'Your document has been uploaded successfully! We are now processing it.',
            policy: {
                id: policy._id,
                fileName: policy.originalName,
                status: policy.status,
                policyType: policy.policyType,
                uploadDate: policy.createdAt
            }
        });
    } catch (error) {
        console.error('Upload error:', error);
        res.status(500).json({
            success: false,
            message: 'We could not upload your document.',
            action: 'Please make sure the file is a valid PDF, JPG, or PNG file under 5MB and try again.'
        });
    }
});

// Process policy (extract text + generate summary)
async function processPolicy(policyId, policyType) {
    try {
        const policy = await Policy.findById(policyId);
        if (!policy) return;

        // Transition to processing
        policy.status = 'processing';
        policy.lastActionTimestamp = new Date();
        await policy.save();

        // Extract text
        const extractedText = await extractText(policy.filePath, policy.fileType);
        policy.extractedText = extractedText;

        // Generate summary using the policy type
        const summary = generateSummary(extractedText, policyType || policy.policyType || 'life');
        policy.summary = summary;

        // Transition to ready
        policy.status = 'ready';
        policy.lastActionTimestamp = new Date();
        await policy.save();

        console.log(`✅ Policy ${policyId} (${policyType}) processed successfully`);
    } catch (error) {
        console.error(`❌ Policy ${policyId} processing failed:`, error.message);
        try {
            const policy = await Policy.findById(policyId);
            if (policy) {
                policy.status = 'failed';
                policy.lastActionTimestamp = new Date();
                await policy.save();
            }
        } catch (saveError) {
            console.error('Failed to update policy status:', saveError.message);
        }
    }
}

// GET /api/policies - Get user's policies
router.get('/', auth, async (req, res) => {
    try {
        const policies = await Policy.find({ user: req.user._id })
            .sort({ createdAt: -1 })
            .select('-extractedText');

        res.json({
            success: true,
            policies
        });
    } catch (error) {
        console.error('Fetch policies error:', error);
        res.status(500).json({
            success: false,
            message: 'We could not load your policies.',
            action: 'Please refresh the page and try again.'
        });
    }
});

// GET /api/policies/:id - Get single policy with summary
router.get('/:id', auth, async (req, res) => {
    try {
        const policy = await Policy.findOne({
            _id: req.params.id,
            user: req.user._id
        });

        if (!policy) {
            return res.status(404).json({
                success: false,
                message: 'We could not find this policy.',
                action: 'The policy may have been deleted. Please go back to your dashboard.'
            });
        }

        res.json({
            success: true,
            policy
        });
    } catch (error) {
        console.error('Fetch policy error:', error);
        res.status(500).json({
            success: false,
            message: 'We could not load this policy.',
            action: 'Please try again.'
        });
    }
});

// GET /api/policies/:id/file - Serve original document
router.get('/:id/file', auth, async (req, res) => {
    try {
        const policy = await Policy.findOne({
            _id: req.params.id,
            user: req.user._id
        });

        // Also allow admin access
        if (!policy) {
            const adminPolicy = await Policy.findById(req.params.id);
            if (!adminPolicy || req.user.role !== 'admin') {
                return res.status(404).json({
                    success: false,
                    message: 'Document not found.',
                    action: 'This document may have been removed.'
                });
            }
            return res.sendFile(path.resolve(adminPolicy.filePath));
        }

        res.sendFile(path.resolve(policy.filePath));
    } catch (error) {
        console.error('File serve error:', error);
        res.status(500).json({
            success: false,
            message: 'We could not load the document.',
            action: 'Please try again.'
        });
    }
});

module.exports = router;
