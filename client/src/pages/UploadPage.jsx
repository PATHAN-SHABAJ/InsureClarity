import { useState, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { policyAPI } from '../api';
import Navbar from '../components/Navbar';
import { FiUploadCloud, FiFile, FiX, FiCheck, FiArrowLeft, FiHeart, FiTruck, FiShield } from 'react-icons/fi';

export default function UploadPage() {
    const [file, setFile] = useState(null);
    const [dragOver, setDragOver] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const fileInputRef = useRef(null);
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const policyType = searchParams.get('type') || 'life';

    const policyTypeMeta = {
        life: {
            label: 'Life Insurance Policy',
            icon: <FiHeart size={14} />,
            gradient: 'linear-gradient(135deg, #f43f5e, #e11d48)',
            shadow: 'rgba(244,63,94,0.25)',
        },
        vehicle: {
            label: 'Vehicle Insurance Policy',
            icon: <FiTruck size={14} />,
            gradient: 'linear-gradient(135deg, #f59e0b, #d97706)',
            shadow: 'rgba(245,158,11,0.25)',
        },
        health: {
            label: 'Health Insurance Policy',
            icon: <FiShield size={14} />,
            gradient: 'linear-gradient(135deg, #10b981, #059669)',
            shadow: 'rgba(16,185,129,0.25)',
        },
    };
    const meta = policyTypeMeta[policyType] || policyTypeMeta['life'];

    const allowedTypes = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png'];
    const maxSize = 5 * 1024 * 1024; // 5MB

    const validateFile = (f) => {
        if (!allowedTypes.includes(f.type)) {
            setError('Only PDF, JPG, and PNG files are allowed. Please select a valid insurance document.');
            return false;
        }
        if (f.size > maxSize) {
            setError('File is too large. Maximum allowed size is 5MB. Please upload a smaller file.');
            return false;
        }
        return true;
    };

    const handleFileSelect = (e) => {
        const selectedFile = e.target.files[0];
        if (selectedFile && validateFile(selectedFile)) {
            setFile(selectedFile);
            setError('');
        }
    };

    const handleDrop = (e) => {
        e.preventDefault();
        setDragOver(false);
        const droppedFile = e.dataTransfer.files[0];
        if (droppedFile && validateFile(droppedFile)) {
            setFile(droppedFile);
            setError('');
        }
    };

    const handleDragOver = (e) => {
        e.preventDefault();
        setDragOver(true);
    };

    const handleDragLeave = () => {
        setDragOver(false);
    };

    const removeFile = () => {
        setFile(null);
        setError('');
        if (fileInputRef.current) fileInputRef.current.value = '';
    };

    const handleUpload = async () => {
        if (!file) return;
        setUploading(true);
        setError('');

        try {
            const formData = new FormData();
            formData.append('document', file);
            formData.append('policyType', policyType);

            const res = await policyAPI.upload(formData);
            setSuccess(res.data.message);

            // Redirect to summary page after a brief pause
            setTimeout(() => {
                navigate(`/summary/${res.data.policy.id}`);
            }, 1500);
        } catch (err) {
            const msg = err.response?.data?.message || 'Upload failed.';
            const action = err.response?.data?.action || 'Please try again.';
            setError(`${msg} ${action}`);
        } finally {
            setUploading(false);
        }
    };

    const formatFileSize = (bytes) => {
        if (bytes < 1024) return bytes + ' B';
        if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
        return (bytes / 1048576).toFixed(1) + ' MB';
    };

    const getFileTypeLabel = (type) => {
        if (type === 'application/pdf') return 'PDF Document';
        if (type.includes('jpeg') || type.includes('jpg')) return 'JPEG Image';
        if (type.includes('png')) return 'PNG Image';
        return 'Document';
    };

    return (
        <div>
            <Navbar />
            <div className="page-container" style={{ maxWidth: '640px' }}>
                <button
                    className="btn btn-ghost"
                    onClick={() => navigate('/select-policy')}
                    style={{ marginBottom: '16px' }}
                    id="back-to-dashboard"
                >
                    <FiArrowLeft size={18} />
                    Back
                </button>

                <div className="glass-card-strong" style={{ padding: '36px' }}>
                    {/* Policy type badge */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px' }}>
                        <span style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px',
                            padding: '6px 14px',
                            borderRadius: '999px',
                            background: meta.gradient,
                            color: '#fff',
                            fontSize: '0.8rem',
                            fontFamily: 'Outfit, sans-serif',
                            fontWeight: 600,
                            boxShadow: `0 4px 12px ${meta.shadow}`,
                            letterSpacing: '0.02em',
                        }}>
                            {meta.icon}
                            {meta.label}
                        </span>
                    </div>

                    <h1 style={{
                        fontFamily: 'Outfit, sans-serif',
                        fontSize: '1.5rem',
                        fontWeight: 700,
                        marginBottom: '8px',
                        color: '#0f172a'
                    }}>
                        Upload Insurance Document
                    </h1>
                    <p style={{ color: '#64748b', marginBottom: '28px', fontSize: '0.92rem' }}>
                        Upload your policy as a PDF, JPG, or PNG file (max 5MB). We'll simplify it for you.
                    </p>

                    {error && (
                        <div className="alert alert-error" style={{ marginBottom: '20px' }}>
                            {error}
                        </div>
                    )}

                    {success && (
                        <div className="alert alert-success" style={{ marginBottom: '20px' }}>
                            <FiCheck size={18} style={{ flexShrink: 0 }} />
                            {success}
                        </div>
                    )}

                    {/* Upload Area */}
                    <div
                        className={`upload-area ${dragOver ? 'dragover' : ''} ${file ? 'has-file' : ''}`}
                        onClick={() => !file && fileInputRef.current?.click()}
                        onDrop={handleDrop}
                        onDragOver={handleDragOver}
                        onDragLeave={handleDragLeave}
                        id="upload-drop-zone"
                    >
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept=".pdf,.jpg,.jpeg,.png"
                            onChange={handleFileSelect}
                            style={{ display: 'none' }}
                            id="file-input"
                        />

                        {!file ? (
                            <>
                                <div className="upload-icon">
                                    <FiUploadCloud size={48} />
                                </div>
                                <div className="upload-text">
                                    Drop your policy document here
                                </div>
                                <div className="upload-subtext">
                                    or click to browse • PDF, JPG, PNG • Max 5MB
                                </div>
                            </>
                        ) : (
                            <div style={{
                                display: 'flex', alignItems: 'center', gap: '16px',
                                textAlign: 'left', width: '100%'
                            }}>
                                <div style={{
                                    width: '56px', height: '56px',
                                    background: 'linear-gradient(135deg, rgba(16,185,129,0.1), rgba(16,185,129,0.2))',
                                    borderRadius: '14px',
                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    flexShrink: 0
                                }}>
                                    <FiFile size={26} style={{ color: '#10b981' }} />
                                </div>
                                <div style={{ flex: 1, minWidth: 0 }}>
                                    <div style={{
                                        fontFamily: 'Outfit, sans-serif', fontWeight: 600,
                                        color: '#1e293b', whiteSpace: 'nowrap',
                                        overflow: 'hidden', textOverflow: 'ellipsis'
                                    }}>
                                        {file.name}
                                    </div>
                                    <div style={{ color: '#64748b', fontSize: '0.82rem', marginTop: '2px' }}>
                                        {getFileTypeLabel(file.type)} • {formatFileSize(file.size)}
                                    </div>
                                </div>
                                <button
                                    onClick={(e) => { e.stopPropagation(); removeFile(); }}
                                    className="btn btn-ghost btn-icon"
                                    style={{ color: '#ef4444' }}
                                    id="remove-file-btn"
                                >
                                    <FiX size={20} />
                                </button>
                            </div>
                        )}
                    </div>

                    {/* Actions */}
                    <div style={{
                        display: 'flex', gap: '12px',
                        marginTop: '24px', justifyContent: 'flex-end'
                    }}>
                        <button
                            className="btn btn-secondary"
                            onClick={() => navigate('/dashboard')}
                            id="cancel-upload-btn"
                        >
                            Cancel
                        </button>
                        <button
                            className="btn btn-primary"
                            onClick={handleUpload}
                            disabled={!file || uploading}
                            id="submit-upload-btn"
                        >
                            {uploading ? (
                                <>
                                    <div className="spinner spinner-sm" style={{
                                        borderTopColor: '#fff', borderColor: 'rgba(255,255,255,0.3)'
                                    }} />
                                    Uploading...
                                </>
                            ) : (
                                <>
                                    <FiUploadCloud size={18} />
                                    Upload & Process
                                </>
                            )}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
