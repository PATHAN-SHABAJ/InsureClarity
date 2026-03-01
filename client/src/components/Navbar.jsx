import { useState, useRef, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { FiUser, FiLogOut, FiShield } from 'react-icons/fi';

export default function Navbar() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const [menuOpen, setMenuOpen] = useState(false);
    const menuRef = useRef(null);

    useEffect(() => {
        function handleClickOutside(e) {
            if (menuRef.current && !menuRef.current.contains(e.target)) {
                setMenuOpen(false);
            }
        }
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleLogout = () => {
        logout();
        navigate('/');
    };

    if (!user) return null;

    const initials = user.name
        ? user.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
        : 'U';

    return (
        <nav className="navbar">
            <Link to="/dashboard" className="navbar-brand">
                <div className="navbar-logo">IC</div>
                <span className="navbar-title">InsureClarity</span>
            </Link>

            <div className="navbar-actions">
                {user.role === 'admin' && (
                    <button
                        className="btn btn-ghost btn-sm"
                        onClick={() => navigate('/admin')}
                        id="admin-panel-btn"
                    >
                        <FiShield size={16} />
                        Admin
                    </button>
                )}

                <div ref={menuRef} style={{ position: 'relative' }}>
                    <button
                        className="profile-btn"
                        onClick={() => setMenuOpen(!menuOpen)}
                        id="profile-menu-btn"
                        aria-label="Profile menu"
                    >
                        {initials}
                    </button>

                    {menuOpen && (
                        <div className="profile-menu">
                            <div style={{ padding: '8px 14px', marginBottom: '4px' }}>
                                <div style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--gray-800)' }}>
                                    {user.name}
                                </div>
                                <div style={{ fontSize: '0.78rem', color: 'var(--gray-400)' }}>
                                    {user.email}
                                </div>
                            </div>
                            <div className="profile-menu-divider" />
                            <button
                                className="profile-menu-item"
                                onClick={() => { setMenuOpen(false); navigate('/dashboard'); }}
                                id="menu-dashboard"
                            >
                                <FiUser size={16} />
                                Dashboard
                            </button>
                            <div className="profile-menu-divider" />
                            <button
                                className="profile-menu-item danger"
                                onClick={handleLogout}
                                id="menu-logout"
                            >
                                <FiLogOut size={16} />
                                Logout
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </nav>
    );
}
