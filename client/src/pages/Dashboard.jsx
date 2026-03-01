import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { policyAPI } from '../api';
import Navbar from '../components/Navbar';
import { FiUploadCloud, FiFileText, FiCalendar, FiEye, FiClock, FiFolder } from 'react-icons/fi';

export default function Dashboard() {
    const [policies, setPolicies] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const navigate = useNavigate();

    useEffect(() => {
        fetchPolicies();
    }, []);

    const fetchPolicies = async () => {
        try {
            const res = await policyAPI.getAll();
            setPolicies(res.data.policies);
        } catch (err) {
            setError(err.response?.data?.message || 'Could not load your policies.');
        } finally {
            setLoading(false);
        }
    };

    const formatDate = (dateStr) => {
        return new Date(dateStr).toLocaleDateString('en-US', {
            year: 'numeric', month: 'short', day: 'numeric'
        });
    };

    const getStatusBadge = (status) => {
        const labels = {
            uploaded: 'Uploaded',
            processing: 'Processing...',
            ready: 'Ready',
            failed: 'Failed'
        };
        return <span className={`badge badge-${status}`}>{labels[status] || status}</span>;
    };

    const getFileIcon = (type) => {
        if (type === 'pdf') return '📄';
        return '🖼️';
    };

    return (
        <div>
            <Navbar />
            <div className="page-container">
                <div className="page-header">
                    <div>
                        <h1 className="page-title">My Policies</h1>
                        <p className="page-subtitle">Upload and understand your insurance documents</p>
                    </div>
                    <button
                        className="btn btn-primary btn-lg"
                        onClick={() => navigate('/select-policy')}
                        id="upload-policy-btn"
                    >
                        <FiUploadCloud size={20} />
                        Upload Policy
                    </button>
                </div>

                {error && (
                    <div className="alert alert-error" style={{ marginBottom: '24px' }}>
                        {error}
                    </div>
                )}

                {loading ? (
                    <div className="loading-container">
                        <div className="spinner" />
                        <p>Loading your policies...</p>
                    </div>
                ) : policies.length === 0 ? (
                    <div className="glass-card" style={{ padding: '0' }}>
                        <div className="empty-state">
                            <div className="empty-state-icon">📋</div>
                            <h3 className="empty-state-title">No policies uploaded yet</h3>
                            <p className="empty-state-text">
                                Upload your insurance policy document and we'll help you understand it in simple words.
                            </p>
                            <button
                                className="btn btn-primary"
                                onClick={() => navigate('/select-policy')}
                                id="empty-upload-btn"
                            >
                                <FiUploadCloud size={18} />
                                Upload Your First Policy
                            </button>
                        </div>
                    </div>
                ) : (
                    <div>
                        {policies.map(policy => (
                            <div className="policy-card" key={policy._id}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flex: 1, minWidth: 0 }}>
                                    <div style={{
                                        width: '48px', height: '48px',
                                        background: 'linear-gradient(135deg, rgba(14,165,233,0.08), rgba(14,165,233,0.15))',
                                        borderRadius: '12px',
                                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                                        fontSize: '1.4rem', flexShrink: 0
                                    }}>
                                        {getFileIcon(policy.fileType)}
                                    </div>
                                    <div className="policy-info">
                                        <div className="policy-name">{policy.originalName}</div>
                                        <div className="policy-date">
                                            <FiCalendar size={12} style={{ marginRight: '4px', verticalAlign: 'middle' }} />
                                            {formatDate(policy.createdAt)}
                                        </div>
                                    </div>
                                </div>
                                <div className="policy-actions">
                                    {getStatusBadge(policy.status)}
                                    {policy.status === 'ready' && (
                                        <button
                                            className="btn btn-primary btn-sm"
                                            onClick={() => navigate(`/summary/${policy._id}`)}
                                            id={`view-summary-${policy._id}`}
                                        >
                                            <FiEye size={15} />
                                            View Summary
                                        </button>
                                    )}
                                    {policy.status === 'processing' && (
                                        <button
                                            className="btn btn-secondary btn-sm"
                                            onClick={fetchPolicies}
                                        >
                                            <FiClock size={15} />
                                            Refresh
                                        </button>
                                    )}
                                    {policy.status === 'failed' && (
                                        <button
                                            className="btn btn-secondary btn-sm"
                                            onClick={() => navigate(`/summary/${policy._id}`)}
                                        >
                                            View Details
                                        </button>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
