const mongoose = require('mongoose');

const policySchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    fileName: {
        type: String,
        required: true
    },
    originalName: {
        type: String,
        required: true
    },
    fileType: {
        type: String,
        enum: ['pdf', 'jpg', 'jpeg', 'png'],
        required: true
    },
    fileSize: {
        type: Number,
        required: true
    },
    filePath: {
        type: String,
        required: true
    },
    policyType: {
        type: String,
        enum: ['life', 'vehicle', 'health'],
        default: 'life'
    },
    status: {
        type: String,
        enum: ['uploaded', 'processing', 'ready', 'failed'],
        default: 'uploaded'
    },
    extractedText: {
        type: String,
        default: ''
    },
    summary: {
        policyName: { type: String, default: '' },
        policyHolderInfo: {
            holderName: { type: String, default: '' },
            policyNumber: { type: String, default: '' },
            insuranceCompany: { type: String, default: '' }
        },
        coverage: { type: String, default: '' },
        premium: { type: String, default: '' },
        duration: { type: String, default: '' },
        exclusions: { type: String, default: '' },
        simpleExplanation: { type: String, default: '' },
        // Vehicle-specific
        vehicleDetails: {
            vehicleType: { type: String, default: '' },
            registrationNo: { type: String, default: '' },
            chassisNo: { type: String, default: '' },
            engineNo: { type: String, default: '' },
            make: { type: String, default: '' },
            model: { type: String, default: '' },
            year: { type: String, default: '' },
            idv: { type: String, default: '' },
            ncb: { type: String, default: '' },
            coverType: { type: String, default: '' },
            thirdPartyLimit: { type: String, default: '' }
        },
        // Life-specific
        lifeDetails: {
            sumAssured: { type: String, default: '' },
            nomineeName: { type: String, default: '' },
            planType: { type: String, default: '' },
            premiumPaymentTerm: { type: String, default: '' },
            maturityBenefit: { type: String, default: '' },
            deathBenefit: { type: String, default: '' },
            surrenderValue: { type: String, default: '' },
            loanFacility: { type: String, default: '' }
        },
        // Health-specific
        healthDetails: {
            sumInsured: { type: String, default: '' },
            roomRentLimit: { type: String, default: '' },
            copay: { type: String, default: '' },
            preExistingWaitPeriod: { type: String, default: '' },
            networkHospitals: { type: String, default: '' },
            cashlessLimit: { type: String, default: '' },
            maternityBenefit: { type: String, default: '' },
            criticalIllnessCover: { type: String, default: '' }
        }
    },
    lastActionTimestamp: {
        type: Date,
        default: Date.now
    },
    lastActionBy: {
        type: String,
        default: ''
    }
}, {
    timestamps: true
});

// Validate state transitions
policySchema.methods.canTransitionTo = function (newStatus) {
    const validTransitions = {
        'uploaded': ['processing'],
        'processing': ['ready', 'failed'],
        'ready': ['uploaded', 'processing', 'ready', 'failed'],
        'failed': ['processing']
    };

    return validTransitions[this.status]?.includes(newStatus) || false;
};

module.exports = mongoose.model('Policy', policySchema);
