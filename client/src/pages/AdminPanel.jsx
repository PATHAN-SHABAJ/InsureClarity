import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { adminAPI } from '../api';
import Navbar from '../components/Navbar';
import {
    FiUsers, FiFileText, FiCheckCircle, FiAlertCircle,
    FiClock, FiTrash2, FiEye, FiRefreshCw, FiArrowLeft,
    FiSearch
} from 'react-icons/fi';

export default function AdminPanel() {
    const [policies, setPolicies] = useState([]);
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [deleteModal, setDeleteModal] = useState(null);
    const [deleting, setDeleting] = useState(false);
    const [regenerating, setRegenerating] = useState(null);
    const [searchTerm, setSearchTerm] = useState('');
    const navigate = useNavigate();

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            const [policiesRes, statsRes] = await Promise.all([
                adminAPI.getPolicies(),
                adminAPI.getStats()
            ]);
            setPolicies(policiesRes.data.policies);
            setStats(statsRes.data.stats);
        } catch (err) {
            setError(err.response?.data?.message || 'Could not load admin data.');
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async () => {
        if (!deleteModal) return;
        setDeleting(true);
        try {
            await adminAPI.deletePolicy(deleteModal._id);
            setPolicies(policies.filter(p => p._id !== deleteModal._id));
            setDeleteModal(null);
            // Refresh stats
            const statsRes = await adminAPI.getStats();
            setStats(statsRes.data.stats);
        } catch (err) {
            setError(err.response?.data?.message || 'Could not delete policy.');
        } finally {
            setDeleting(false);
        }
    };

    const handleRegenerate = async (policyId) => {
        setRegenerating(policyId);
        try {
            await adminAPI.regenerateSummary(policyId);
            await fetchData();
        } catch (err) {
            setError(err.response?.data?.message || 'Could not regenerate summary.');
        } finally {
            setRegenerating(null);
        }
    };

    const viewFile = (policyId) => {
        const token = localStorage.getItem('token');
        window.open(`http://localhost:5000/api/policies/${policyId}/file?token=${token}`, '_blank');
    };

    const formatDate = (dateStr) => {
        return new Date(dateStr).toLocaleDateString('en-US', {
            year: 'numeric', month: 'short', day: 'numeric',
            hour: '2-digit', minute: '2-digit'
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

    const filteredPolicies = policies.filter(p => {
        const search = searchTerm.toLowerCase();
        return (
            p.originalName?.toLowerCase().includes(search) ||
            p.user?.name?.toLowerCase().includes(search) ||
            p.user?.email?.toLowerCase().includes(search)
        );
    });

    if (loading) {
        return (
            <div>
                <Navbar />
                <div className="loading-container" style={{ minHeight: '60vh' }}>
                    <div className="spinner" />
                    <p>Loading admin panel...</p>
                </div>
            </div>
        );
    }

    return (
        <div>
            <Navbar />
            <div className="page-container">
                <div className="page-header">
                    <div>
                        <h1 className="page-title">Admin Panel</h1>
                        <p className="page-subtitle">Manage all uploaded policies and users</p>
                    </div>
                    <button
                        className="btn btn-ghost"
                        onClick={() => navigate('/dashboard')}
                    >
                        <FiArrowLeft size={16} /> Dashboard
                    </button>
                </div>

                {error && (
                    <div className="alert alert-error" style={{ marginBottom: '24px' }}>
                        {error}
                        <button
                            onClick={() => setError('')}
                            style={{
                                marginLeft: 'auto', background: 'none', border: 'none',
                                cursor: 'pointer', color: 'inherit', fontSize: '1.2rem'
                            }}
                        >×</button>
                    </div>
                )}

                {/* Stats */}
                {stats && (
                    <div className="stats-grid">
                        <div className="stat-card">
                            <div className="stat-number">{stats.totalUsers}</div>
                            <div className="stat-label"><FiUsers size={14} style={{ marginRight: '4px' }} />Total Users</div>
                        </div>
                        <div className="stat-card">
                            <div className="stat-number">{stats.totalPolicies}</div>
                            <div className="stat-label"><FiFileText size={14} style={{ marginRight: '4px' }} />Total Policies</div>
                        </div>
                        <div className="stat-card">
                            <div className="stat-number" style={{
                                background: 'linear-gradient(135deg, #10b981, #34d399)',
                                WebkitBackgroundClip: 'text',
                                WebkitTextFillColor: 'transparent',
                                backgroundClip: 'text'
                            }}>{stats.readyPolicies}</div>
                            <div className="stat-label"><FiCheckCircle size={14} style={{ marginRight: '4px' }} />Processed</div>
                        </div>
                        <div className="stat-card">
                            <div className="stat-number" style={{
                                background: 'linear-gradient(135deg, #ef4444, #f87171)',
                                WebkitBackgroundClip: 'text',
                                WebkitTextFillColor: 'transparent',
                                backgroundClip: 'text'
                            }}>{stats.failedPolicies}</div>
                            <div className="stat-label"><FiAlertCircle size={14} style={{ marginRight: '4px' }} />Failed</div>
                        </div>
                    </div>
                )}

                {/* Search */}
                <div style={{ marginBottom: '20px', position: 'relative', maxWidth: '400px' }}>
                    <FiSearch style={{
                        position: 'absolute', left: '14px', top: '50%',
                        transform: 'translateY(-50%)', color: '#94a3b8'
                    }} />
                    <input
                        className="input-field"
                        placeholder="Search by user name, email, or file name..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        style={{ paddingLeft: '40px' }}
                        id="admin-search"
                    />
                </div>

                {/* Policies Table */}
                <div className="glass-card-strong" style={{ padding: '0', overflow: 'hidden' }}>
                    <div className="table-container">
                        <table className="data-table">
                            <thead>
                                <tr>
                                    <th>User</th>
                                    <th>File Name</th>
                                    <th>Upload Date</th>
                                    <th>Status</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredPolicies.length === 0 ? (
                                    <tr>
                                        <td colSpan={5} style={{ textAlign: 'center', padding: '40px', color: '#94a3b8' }}>
                                            {searchTerm ? 'No matching policies found.' : 'No policies uploaded yet.'}
                                        </td>
                                    </tr>
                                ) : (
                                    filteredPolicies.map(policy => (
                                        <tr key={policy._id}>
                                            <td>
                                                <div style={{ fontWeight: 600, color: '#1e293b', fontSize: '0.88rem' }}>
                                                    {policy.user?.name || 'Unknown'}
                                                </div>
                                                <div style={{ fontSize: '0.78rem', color: '#94a3b8' }}>
                                                    {policy.user?.email || ''}
                                                </div>
                                            </td>
                                            <td>
                                                <div style={{
                                                    maxWidth: '200px', whiteSpace: 'nowrap',
                                                    overflow: 'hidden', textOverflow: 'ellipsis'
                                                }}>
                                                    {policy.originalName}
                                                </div>
                                            </td>
                                            <td style={{ fontSize: '0.82rem', color: '#64748b' }}>
                                                {formatDate(policy.createdAt)}
                                            </td>
                                            <td>{getStatusBadge(policy.status)}</td>
                                            <td>
                                                <div style={{ display: 'flex', gap: '6px' }}>
                                                    <button
                                                        className="btn btn-ghost btn-sm btn-icon"
                                                        onClick={() => viewFile(policy._id)}
                                                        title="View File"
                                                        id={`admin-view-${policy._id}`}
                                                    >
                                                        <FiEye size={16} />
                                                    </button>
                                                    {(policy.status === 'failed' || policy.status === 'ready') && (
                                                        <button
                                                            className="btn btn-ghost btn-sm btn-icon"
                                                            onClick={() => handleRegenerate(policy._id)}
                                                            title="Regenerate Summary"
                                                            disabled={regenerating === policy._id}
                                                            id={`admin-regen-${policy._id}`}
                                                            style={regenerating === policy._id ? { animation: 'spin 1s linear infinite' } : {}}
                                                        >
                                                            <FiRefreshCw size={16} />
                                                        </button>
                                                    )}
                                                    <button
                                                        className="btn btn-ghost btn-sm btn-icon"
                                                        onClick={() => setDeleteModal(policy)}
                                                        title="Delete"
                                                        style={{ color: '#ef4444' }}
                                                        id={`admin-delete-${policy._id}`}
                                                    >
                                                        <FiTrash2 size={16} />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {/* Delete Confirmation Modal */}
            {deleteModal && (
                <div className="modal-overlay" onClick={() => !deleting && setDeleteModal(null)}>
                    <div className="modal" onClick={e => e.stopPropagation()}>
                        <h3 className="modal-title" style={{ color: '#dc2626' }}>
                            Delete Policy?
                        </h3>
                        <p className="modal-text">
                            Are you sure you want to delete <strong>{deleteModal.originalName}</strong>?
                            This will permanently remove the file and its summary. This action cannot be undone.
                        </p>
                        <div className="modal-actions">
                            <button
                                className="btn btn-secondary"
                                onClick={() => setDeleteModal(null)}
                                disabled={deleting}
                                id="cancel-delete-btn"
                            >
                                Cancel
                            </button>
                            <button
                                className="btn btn-danger"
                                onClick={handleDelete}
                                disabled={deleting}
                                id="confirm-delete-btn"
                            >
                                {deleting ? (
                                    <>
                                        <div className="spinner spinner-sm" style={{
                                            borderTopColor: '#fff', borderColor: 'rgba(255,255,255,0.3)'
                                        }} />
                                        Deleting...
                                    </>
                                ) : (
                                    <>
                                        <FiTrash2 size={16} />
                                        Delete
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
