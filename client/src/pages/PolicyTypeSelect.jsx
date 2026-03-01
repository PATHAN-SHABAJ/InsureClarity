import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { FiArrowLeft, FiHeart, FiTruck, FiShield, FiArrowRight } from 'react-icons/fi';
import { useState } from 'react';

const policyTypes = [
    {
        id: 'life',
        title: 'Life Insurance',
        description: 'Term life, whole life, endowment & other life insurance policies',
        icon: <FiHeart size={32} />,
        gradient: 'linear-gradient(135deg, #f43f5e, #e11d48)',
        shadowColor: 'rgba(244, 63, 94, 0.3)',
        bgLight: 'rgba(244, 63, 94, 0.08)',
        bgHover: 'rgba(244, 63, 94, 0.14)',
        borderColor: 'rgba(244, 63, 94, 0.2)',
    },
    {
        id: 'vehicle',
        title: 'Vehicle Policy',
        description: 'Car, bike, commercial vehicle & motor insurance policies',
        icon: <FiTruck size={32} />,
        gradient: 'linear-gradient(135deg, #f59e0b, #d97706)',
        shadowColor: 'rgba(245, 158, 11, 0.3)',
        bgLight: 'rgba(245, 158, 11, 0.08)',
        bgHover: 'rgba(245, 158, 11, 0.14)',
        borderColor: 'rgba(245, 158, 11, 0.2)',
    },
    {
        id: 'health',
        title: 'Health Insurance',
        description: 'Individual, family floater & group health insurance policies',
        icon: <FiShield size={32} />,
        gradient: 'linear-gradient(135deg, #10b981, #059669)',
        shadowColor: 'rgba(16, 185, 129, 0.3)',
        bgLight: 'rgba(16, 185, 129, 0.08)',
        bgHover: 'rgba(16, 185, 129, 0.14)',
        borderColor: 'rgba(16, 185, 129, 0.2)',
    },
];

export default function PolicyTypeSelect() {
    const navigate = useNavigate();
    const [hoveredCard, setHoveredCard] = useState(null);

    return (
        <div>
            <Navbar />
            <div className="page-container" style={{ maxWidth: '820px' }}>
                <button
                    className="btn btn-ghost"
                    onClick={() => navigate('/dashboard')}
                    style={{ marginBottom: '16px' }}
                    id="back-to-dashboard"
                >
                    <FiArrowLeft size={18} />
                    Back to Dashboard
                </button>

                <div className="glass-card-strong" style={{ padding: '40px 36px' }}>
                    <div style={{ textAlign: 'center', marginBottom: '36px' }}>
                        <h1 style={{
                            fontFamily: 'Outfit, sans-serif',
                            fontSize: '1.6rem',
                            fontWeight: 700,
                            marginBottom: '8px',
                            color: '#0f172a'
                        }}>
                            Select Policy Type
                        </h1>
                        <p style={{ color: '#64748b', fontSize: '0.95rem' }}>
                            Choose the type of insurance policy you want to upload
                        </p>
                    </div>

                    <div style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(3, 1fr)',
                        gap: '20px',
                    }}>
                        {policyTypes.map((policy) => {
                            const isHovered = hoveredCard === policy.id;
                            return (
                                <div
                                    key={policy.id}
                                    onClick={() => navigate(`/upload?type=${policy.id}`)}
                                    onMouseEnter={() => setHoveredCard(policy.id)}
                                    onMouseLeave={() => setHoveredCard(null)}
                                    id={`policy-type-${policy.id}`}
                                    style={{
                                        padding: '28px 20px',
                                        borderRadius: '20px',
                                        border: `1.5px solid ${isHovered ? policy.borderColor : 'rgba(226, 232, 240, 0.6)'}`,
                                        background: isHovered ? policy.bgHover : policy.bgLight,
                                        cursor: 'pointer',
                                        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                                        transform: isHovered ? 'translateY(-6px)' : 'translateY(0)',
                                        boxShadow: isHovered
                                            ? `0 12px 32px ${policy.shadowColor}`
                                            : '0 2px 12px rgba(0,0,0,0.04)',
                                        display: 'flex',
                                        flexDirection: 'column',
                                        alignItems: 'center',
                                        textAlign: 'center',
                                        gap: '16px',
                                        position: 'relative',
                                        overflow: 'hidden',
                                    }}
                                >
                                    {/* Decorative shimmer */}
                                    <div style={{
                                        position: 'absolute',
                                        top: 0,
                                        left: 0,
                                        right: 0,
                                        height: '3px',
                                        background: policy.gradient,
                                        opacity: isHovered ? 1 : 0,
                                        transition: 'opacity 0.3s ease',
                                    }} />

                                    {/* Icon */}
                                    <div style={{
                                        width: '64px',
                                        height: '64px',
                                        borderRadius: '18px',
                                        background: policy.gradient,
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        color: '#fff',
                                        boxShadow: `0 6px 20px ${policy.shadowColor}`,
                                        transition: 'transform 0.3s ease',
                                        transform: isHovered ? 'scale(1.1)' : 'scale(1)',
                                    }}>
                                        {policy.icon}
                                    </div>

                                    {/* Text */}
                                    <div>
                                        <h3 style={{
                                            fontFamily: 'Outfit, sans-serif',
                                            fontWeight: 700,
                                            fontSize: '1.05rem',
                                            color: '#1e293b',
                                            marginBottom: '6px',
                                        }}>
                                            {policy.title}
                                        </h3>
                                        <p style={{
                                            fontSize: '0.8rem',
                                            color: '#64748b',
                                            lineHeight: 1.5,
                                            margin: 0
                                        }}>
                                            {policy.description}
                                        </p>
                                    </div>

                                    {/* Arrow indicator */}
                                    <div style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '4px',
                                        fontSize: '0.82rem',
                                        fontFamily: 'Outfit, sans-serif',
                                        fontWeight: 600,
                                        color: isHovered ? '#0f172a' : '#94a3b8',
                                        transition: 'all 0.3s ease',
                                        marginTop: '4px',
                                    }}>
                                        Upload
                                        <FiArrowRight
                                            size={14}
                                            style={{
                                                transition: 'transform 0.3s ease',
                                                transform: isHovered ? 'translateX(4px)' : 'translateX(0)',
                                            }}
                                        />
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>
        </div>
    );
}
