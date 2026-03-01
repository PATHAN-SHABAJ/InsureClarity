import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { FiMail, FiLock, FiUser, FiArrowRight, FiShield, FiEye, FiEyeOff } from 'react-icons/fi';

export default function AuthPage() {
    const [isLogin, setIsLogin] = useState(true);
    const [formData, setFormData] = useState({ name: '', email: '', password: '' });
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const { login, register } = useAuth();
    const navigate = useNavigate();

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
        setError('');
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            let user;
            if (isLogin) {
                user = await login(formData.email, formData.password);
            } else {
                if (!formData.name.trim()) {
                    setError('Please enter your name.');
                    setLoading(false);
                    return;
                }
                user = await register(formData.name, formData.email, formData.password);
            }

            if (user.role === 'admin') {
                navigate('/admin');
            } else {
                navigate('/dashboard');
            }
        } catch (err) {
            const msg = err.response?.data?.message || 'Something went wrong. Please try again.';
            const action = err.response?.data?.action || '';
            setError(action ? `${msg} ${action}` : msg);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={{
            minHeight: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
            background: 'linear-gradient(135deg, #e0f2fe 0%, #f0f9ff 30%, #ffffff 60%, #e0f2fe 100%)'
        }}>
            {/* Decorative orbs */}
            <div style={{
                position: 'fixed', top: '-100px', right: '-100px',
                width: '400px', height: '400px',
                background: 'radial-gradient(circle, rgba(14,165,233,0.1) 0%, transparent 70%)',
                borderRadius: '50%', pointerEvents: 'none'
            }} />
            <div style={{
                position: 'fixed', bottom: '-80px', left: '-80px',
                width: '350px', height: '350px',
                background: 'radial-gradient(circle, rgba(56,189,248,0.08) 0%, transparent 70%)',
                borderRadius: '50%', pointerEvents: 'none'
            }} />

            <div className="glass-card-strong" style={{
                width: '100%',
                maxWidth: '440px',
                padding: '40px 36px',
                position: 'relative',
                zIndex: 1
            }}>
                {/* Logo */}
                <div style={{ textAlign: 'center', marginBottom: '32px' }}>
                    <div style={{
                        width: '64px', height: '64px',
                        background: 'linear-gradient(135deg, #38bdf8, #0284c7)',
                        borderRadius: '16px',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginBottom: '16px',
                        boxShadow: '0 8px 24px rgba(14, 165, 233, 0.3)',
                        fontSize: '1.5rem',
                        fontWeight: 800,
                        color: '#fff',
                        fontFamily: 'Outfit, sans-serif'
                    }}>
                        IC
                    </div>
                    <h1 style={{
                        fontFamily: 'Outfit, sans-serif',
                        fontSize: '1.8rem',
                        fontWeight: 800,
                        background: 'linear-gradient(135deg, #0c4a6e, #0ea5e9)',
                        WebkitBackgroundClip: 'text',
                        WebkitTextFillColor: 'transparent',
                        backgroundClip: 'text',
                        marginBottom: '4px'
                    }}>
                        InsureClarity
                    </h1>
                    <p style={{
                        color: '#94a3b8',
                        fontSize: '0.9rem'
                    }}>
                        Understand your insurance, simply.
                    </p>
                </div>

                {/* Toggle */}
                <div style={{
                    display: 'flex',
                    background: 'rgba(14, 165, 233, 0.06)',
                    borderRadius: '12px',
                    padding: '4px',
                    marginBottom: '28px',
                    border: '1px solid rgba(14, 165, 233, 0.1)'
                }}>
                    <button
                        onClick={() => { setIsLogin(true); setError(''); }}
                        id="login-tab"
                        style={{
                            flex: 1,
                            padding: '10px',
                            borderRadius: '10px',
                            border: 'none',
                            cursor: 'pointer',
                            fontFamily: 'Outfit, sans-serif',
                            fontWeight: 600,
                            fontSize: '0.9rem',
                            transition: 'all 0.25s ease',
                            background: isLogin ? 'white' : 'transparent',
                            color: isLogin ? '#0369a1' : '#94a3b8',
                            boxShadow: isLogin ? '0 2px 8px rgba(14, 165, 233, 0.12)' : 'none'
                        }}
                    >
                        Log In
                    </button>
                    <button
                        onClick={() => { setIsLogin(false); setError(''); }}
                        id="signup-tab"
                        style={{
                            flex: 1,
                            padding: '10px',
                            borderRadius: '10px',
                            border: 'none',
                            cursor: 'pointer',
                            fontFamily: 'Outfit, sans-serif',
                            fontWeight: 600,
                            fontSize: '0.9rem',
                            transition: 'all 0.25s ease',
                            background: !isLogin ? 'white' : 'transparent',
                            color: !isLogin ? '#0369a1' : '#94a3b8',
                            boxShadow: !isLogin ? '0 2px 8px rgba(14, 165, 233, 0.12)' : 'none'
                        }}
                    >
                        Sign Up
                    </button>
                </div>

                {/* Error */}
                {error && (
                    <div className="alert alert-error" style={{ marginBottom: '20px' }}>
                        {error}
                    </div>
                )}

                {/* Form */}
                <form onSubmit={handleSubmit}>
                    {!isLogin && (
                        <div className="input-group" style={{ marginBottom: '16px' }}>
                            <label htmlFor="name">Full Name</label>
                            <div style={{ position: 'relative' }}>
                                <FiUser style={{
                                    position: 'absolute', left: '14px', top: '50%',
                                    transform: 'translateY(-50%)', color: '#94a3b8', fontSize: '1.1rem'
                                }} />
                                <input
                                    id="name"
                                    name="name"
                                    type="text"
                                    className="input-field"
                                    placeholder="Enter your full name"
                                    value={formData.name}
                                    onChange={handleChange}
                                    style={{ paddingLeft: '42px' }}
                                />
                            </div>
                        </div>
                    )}

                    <div className="input-group" style={{ marginBottom: '16px' }}>
                        <label htmlFor="email">Email Address</label>
                        <div style={{ position: 'relative' }}>
                            <FiMail style={{
                                position: 'absolute', left: '14px', top: '50%',
                                transform: 'translateY(-50%)', color: '#94a3b8', fontSize: '1.1rem'
                            }} />
                            <input
                                id="email"
                                name="email"
                                type="email"
                                className="input-field"
                                placeholder="you@example.com"
                                value={formData.email}
                                onChange={handleChange}
                                required
                                style={{ paddingLeft: '42px' }}
                            />
                        </div>
                    </div>

                    <div className="input-group" style={{ marginBottom: '24px' }}>
                        <label htmlFor="password">Password</label>
                        <div style={{ position: 'relative' }}>
                            <FiLock style={{
                                position: 'absolute', left: '14px', top: '50%',
                                transform: 'translateY(-50%)', color: '#94a3b8', fontSize: '1.1rem'
                            }} />
                            <input
                                id="password"
                                name="password"
                                type={showPassword ? 'text' : 'password'}
                                className="input-field"
                                placeholder="••••••••"
                                value={formData.password}
                                onChange={handleChange}
                                required
                                minLength={6}
                                style={{ paddingLeft: '42px', paddingRight: '42px' }}
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                style={{
                                    position: 'absolute', right: '14px', top: '50%',
                                    transform: 'translateY(-50%)', background: 'none',
                                    border: 'none', cursor: 'pointer', color: '#94a3b8',
                                    display: 'flex', alignItems: 'center', padding: '2px'
                                }}
                                aria-label={showPassword ? 'Hide password' : 'Show password'}
                            >
                                {showPassword ? <FiEyeOff size={18} /> : <FiEye size={18} />}
                            </button>
                        </div>
                    </div>

                    <button
                        type="submit"
                        className="btn btn-primary btn-lg"
                        disabled={loading}
                        id="auth-submit-btn"
                        style={{ width: '100%' }}
                    >
                        {loading ? (
                            <>
                                <div className="spinner spinner-sm" style={{ borderTopColor: '#fff', borderColor: 'rgba(255,255,255,0.3)' }} />
                                {isLogin ? 'Logging in...' : 'Creating account...'}
                            </>
                        ) : (
                            <>
                                {isLogin ? 'Log In' : 'Create Account'}
                                <FiArrowRight size={18} />
                            </>
                        )}
                    </button>
                </form>

                {/* Admin hint */}
                <div style={{
                    marginTop: '24px',
                    padding: '12px 16px',
                    background: 'rgba(14, 165, 233, 0.04)',
                    borderRadius: '10px',
                    border: '1px solid rgba(14, 165, 233, 0.08)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px'
                }}>
                    <FiShield size={16} style={{ color: '#0ea5e9', flexShrink: 0 }} />
                    <span style={{ fontSize: '0.78rem', color: '#64748b' }}>
                        Admin? Use <strong>admin@insureclarity.com</strong> / <strong>admin123</strong>
                    </span>
                </div>
            </div>
        </div>
    );
}
