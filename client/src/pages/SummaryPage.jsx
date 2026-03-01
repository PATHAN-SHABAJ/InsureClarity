import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { policyAPI } from '../api';
import Navbar from '../components/Navbar';
import { FiArrowLeft, FiFileText, FiExternalLink, FiShield, FiDollarSign, FiClock, FiAlertCircle, FiCheckCircle, FiUser, FiHash, FiBriefcase, FiTruck, FiHeart, FiActivity } from 'react-icons/fi';

export default function SummaryPage() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [policy, setPolicy] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        fetchPolicy();
    }, [id]);

    useEffect(() => {
        // Auto-refresh if processing
        if (policy && policy.status === 'processing') {
            const interval = setInterval(fetchPolicy, 3000);
            return () => clearInterval(interval);
        }
    }, [policy?.status]);

    const fetchPolicy = async () => {
        try {
            const res = await policyAPI.getOne(id);
            setPolicy(res.data.policy);
        } catch (err) {
            setError(err.response?.data?.message || 'Could not load this policy.');
        } finally {
            setLoading(false);
        }
    };

    const viewOriginal = () => {
        const token = localStorage.getItem('token');
        window.open(`http://localhost:5000/api/policies/${id}/file?token=${token}`, '_blank');
    };

    if (loading) {
        return (
            <div>
                <Navbar />
                <div className="loading-container" style={{ minHeight: '60vh' }}>
                    <div className="spinner" />
                    <p>Loading your policy summary...</p>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div>
                <Navbar />
                <div className="page-container" style={{ maxWidth: '640px' }}>
                    <div className="alert alert-error">{error}</div>
                    <button className="btn btn-secondary" onClick={() => navigate('/dashboard')} style={{ marginTop: '16px' }}>
                        <FiArrowLeft size={16} /> Back to Dashboard
                    </button>
                </div>
            </div>
        );
    }

    if (!policy) return null;

    // Processing state
    if (policy.status === 'processing') {
        return (
            <div>
                <Navbar />
                <div className="page-container" style={{ maxWidth: '640px' }}>
                    <button
                        className="btn btn-ghost"
                        onClick={() => navigate('/dashboard')}
                        style={{ marginBottom: '16px' }}
                    >
                        <FiArrowLeft size={18} /> Back to Dashboard
                    </button>
                    <div className="glass-card-strong" style={{ padding: '48px', textAlign: 'center' }}>
                        <div className="spinner" style={{ margin: '0 auto 24px' }} />
                        <h2 style={{ fontFamily: 'Outfit, sans-serif', marginBottom: '8px' }}>
                            Processing Your Document
                        </h2>
                        <p style={{ color: '#64748b' }}>
                            We're reading and simplifying your policy. This usually takes a few seconds...
                        </p>
                    </div>
                </div>
            </div>
        );
    }

    // Failed state
    if (policy.status === 'failed') {
        return (
            <div>
                <Navbar />
                <div className="page-container" style={{ maxWidth: '640px' }}>
                    <button
                        className="btn btn-ghost"
                        onClick={() => navigate('/dashboard')}
                        style={{ marginBottom: '16px' }}
                    >
                        <FiArrowLeft size={18} /> Back to Dashboard
                    </button>
                    <div className="glass-card-strong" style={{ padding: '48px', textAlign: 'center' }}>
                        <div style={{ fontSize: '3rem', marginBottom: '16px' }}>😔</div>
                        <h2 style={{ fontFamily: 'Outfit, sans-serif', marginBottom: '8px', color: '#dc2626' }}>
                            Processing Failed
                        </h2>
                        <p style={{ color: '#64748b', maxWidth: '400px', margin: '0 auto 24px' }}>
                            We couldn't read your document. It might be corrupted, password-protected, or the text isn't readable.
                        </p>
                        <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
                            <button className="btn btn-secondary" onClick={() => navigate('/upload')}>
                                Upload Another
                            </button>
                            <button className="btn btn-primary" onClick={viewOriginal}>
                                <FiExternalLink size={16} /> View Original
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    // Ready state - show summary
    const { summary, policyType } = policy;

    // Helper: render a detail row
    const DetailRow = ({ label, value, mono }) => {
        if (!value) return null;
        return (
            <div>
                <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginBottom: '4px' }}>{label}</div>
                <div style={{ fontSize: '0.92rem', fontWeight: 600, color: '#0f172a', fontFamily: mono ? 'monospace' : 'inherit' }}>{value}</div>
            </div>
        );
    };

    // Type-specific detail panel
    const renderTypeDetails = () => {
        if (policyType === 'vehicle') {
            const v = summary?.vehicleDetails || {};
            const fields = [
                { label: '🚗 Vehicle Type', value: v.vehicleType },
                { label: '📋 Registration No', value: v.registrationNo, mono: true },
                { label: '🔢 Chassis No', value: v.chassisNo, mono: true },
                { label: '⚙️ Engine No', value: v.engineNo, mono: true },
                { label: '🏭 Make', value: v.make },
                { label: '🚙 Model', value: v.model },
                { label: '📅 Year of Manufacture', value: v.year },
                { label: '💰 IDV', value: v.idv },
                { label: '🎁 No-Claim Bonus', value: v.ncb },
                { label: '📄 Cover Type', value: v.coverType },
                { label: '⚖️ Third-Party Limit', value: v.thirdPartyLimit },
            ].filter(f => f.value);
            if (fields.length === 0) return null;
            return (
                <div className="glass-card-strong" style={{ padding: '24px 28px', marginBottom: '24px' }}>
                    <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#f59e0b', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <FiTruck size={15} /> Vehicle Policy Details
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '16px' }}>
                        {fields.map(f => <DetailRow key={f.label} label={f.label} value={f.value} mono={f.mono} />)}
                    </div>
                </div>
            );
        }
        if (policyType === 'health') {
            const h = summary?.healthDetails || {};
            const fields = [
                { label: '💰 Sum Insured', value: h.sumInsured },
                { label: '🛏️ Room Rent Limit', value: h.roomRentLimit },
                { label: '💳 Co-Pay', value: h.copay },
                { label: '⏳ PED Waiting Period', value: h.preExistingWaitPeriod },
                { label: '🏨 Network Hospitals', value: h.networkHospitals },
                { label: '🏧 Cashless Limit', value: h.cashlessLimit },
                { label: '🤱 Maternity Benefit', value: h.maternityBenefit },
                { label: '❤️ Critical Illness Cover', value: h.criticalIllnessCover },
            ].filter(f => f.value);
            if (fields.length === 0) return null;
            return (
                <div className="glass-card-strong" style={{ padding: '24px 28px', marginBottom: '24px' }}>
                    <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#10b981', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <FiActivity size={15} /> Health Policy Details
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
                        {fields.map(f => <DetailRow key={f.label} label={f.label} value={f.value} />)}
                    </div>
                </div>
            );
        }
        // Life (default)
        const l = summary?.lifeDetails || {};
        const fields = [
            { label: '📋 Plan Type', value: l.planType },
            { label: '💰 Sum Assured', value: l.sumAssured },
            { label: '👤 Nominee', value: l.nomineeName },
            { label: '⏱️ Premium Payment Term', value: l.premiumPaymentTerm },
            { label: '🎯 Maturity Benefit', value: l.maturityBenefit },
            { label: '💔 Death Benefit', value: l.deathBenefit },
            { label: '💼 Surrender Value', value: l.surrenderValue },
            { label: '🏦 Loan Facility', value: l.loanFacility },
        ].filter(f => f.value);
        if (fields.length === 0) return null;
        return (
            <div className="glass-card-strong" style={{ padding: '24px 28px', marginBottom: '24px' }}>
                <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#f43f5e', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <FiHeart size={15} /> Life Policy Details
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
                    {fields.map(f => <DetailRow key={f.label} label={f.label} value={f.value} />)}
                </div>
            </div>
        );
    };


    return (
        <div>
            <Navbar />
            <div className="page-container" style={{ maxWidth: '800px' }}>
                <button
                    className="btn btn-ghost"
                    onClick={() => navigate('/dashboard')}
                    style={{ marginBottom: '16px' }}
                    id="back-btn"
                >
                    <FiArrowLeft size={18} /> Back to Dashboard
                </button>

                {/* Header Card */}
                <div className="glass-card-strong" style={{ padding: '28px 32px', marginBottom: '24px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                            <div style={{
                                width: '52px', height: '52px',
                                background: 'linear-gradient(135deg, rgba(14,165,233,0.1), rgba(14,165,233,0.2))',
                                borderRadius: '14px',
                                display: 'flex', alignItems: 'center', justifyContent: 'center'
                            }}>
                                <FiFileText size={24} style={{ color: '#0ea5e9' }} />
                            </div>
                            <div>
                                <h1 style={{
                                    fontFamily: 'Outfit, sans-serif', fontSize: '1.4rem',
                                    fontWeight: 700, color: '#0f172a', marginBottom: '2px'
                                }}>
                                    {summary?.policyName || 'Insurance Policy'}
                                </h1>
                                <p style={{ color: '#94a3b8', fontSize: '0.85rem' }}>
                                    {policy.originalName}
                                </p>
                            </div>
                        </div>
                        <button
                            className="btn btn-secondary"
                            onClick={viewOriginal}
                            id="view-original-btn"
                        >
                            <FiExternalLink size={16} />
                            View Original Document
                        </button>
                    </div>
                </div>

                {/* Policy Holder Info */}
                {(summary?.policyHolderInfo?.holderName || summary?.policyHolderInfo?.policyNumber || summary?.policyHolderInfo?.insuranceCompany) && (
                    <div className="glass-card-strong" style={{ padding: '24px 28px', marginBottom: '24px' }}>
                        <div style={{
                            fontSize: '0.85rem', fontWeight: 600, color: '#0ea5e9',
                            textTransform: 'uppercase', letterSpacing: '0.05em',
                            marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px'
                        }}>
                            <FiUser size={15} /> Policy Holder Information
                        </div>
                        <div style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                            gap: '16px'
                        }}>
                            {summary.policyHolderInfo.holderName && (
                                <div>
                                    <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                        <FiUser size={12} /> Policy Holder
                                    </div>
                                    <div style={{ fontSize: '0.95rem', fontWeight: 600, color: '#0f172a' }}>
                                        {summary.policyHolderInfo.holderName}
                                    </div>
                                </div>
                            )}
                            {summary.policyHolderInfo.policyNumber && (
                                <div>
                                    <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                        <FiHash size={12} /> Policy Number
                                    </div>
                                    <div style={{ fontSize: '0.95rem', fontWeight: 600, color: '#0f172a', fontFamily: 'monospace' }}>
                                        {summary.policyHolderInfo.policyNumber}
                                    </div>
                                </div>
                            )}
                            {summary.policyHolderInfo.insuranceCompany && (
                                <div>
                                    <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                        <FiBriefcase size={12} /> Insurance Company
                                    </div>
                                    <div style={{ fontSize: '0.95rem', fontWeight: 600, color: '#0f172a' }}>
                                        {summary.policyHolderInfo.insuranceCompany}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* Type-specific detail panel (Vehicle / Health / Life) */}
                {renderTypeDetails()}

                {/* Summary Sections */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '16px', marginBottom: '16px' }}>
                    <div className="summary-section">
                        <div className="summary-label">
                            <FiShield size={15} /> Coverage
                        </div>
                        <div className="summary-value">{summary?.coverage || 'Not specified'}</div>
                    </div>

                    <div className="summary-section">
                        <div className="summary-label">
                            <FiDollarSign size={15} /> Premium Amount
                        </div>
                        <div className="summary-value">{summary?.premium || 'Not specified'}</div>
                    </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '16px', marginBottom: '16px' }}>
                    <div className="summary-section">
                        <div className="summary-label">
                            <FiClock size={15} /> Duration
                        </div>
                        <div className="summary-value">{summary?.duration || 'Not specified'}</div>
                    </div>

                    <div className="summary-section">
                        <div className="summary-label">
                            <FiAlertCircle size={15} /> Exclusions
                        </div>
                        <div className="summary-value">{summary?.exclusions || 'Not specified'}</div>
                    </div>
                </div>

                {/* In Simple Words Section */}
                <div className="summary-section" style={{
                    background: 'linear-gradient(135deg, rgba(14,165,233,0.04), rgba(56,189,248,0.06))',
                    border: '1px solid rgba(14,165,233,0.15)',
                    padding: '28px'
                }}>
                    <div className="summary-label" style={{ fontSize: '0.95rem', marginBottom: '14px' }}>
                        <FiCheckCircle size={18} /> In Simple Words
                    </div>
                    <div className="summary-value" style={{ fontSize: '0.95rem', lineHeight: '1.8' }}>
                        {summary?.simpleExplanation || 'Summary not available.'}
                    </div>
                </div>

                {/* Status info */}
                <div style={{
                    marginTop: '24px', padding: '12px 16px',
                    background: 'rgba(14, 165, 233, 0.03)',
                    borderRadius: '10px',
                    border: '1px solid rgba(14, 165, 233, 0.06)',
                    display: 'flex', alignItems: 'center', gap: '8px',
                    fontSize: '0.8rem', color: '#94a3b8'
                }}>
                    <FiCheckCircle size={14} style={{ color: '#10b981' }} />
                    Summary generated successfully. For the most accurate details, always refer to the original document.
                </div>
            </div>
        </div>
    );
}
