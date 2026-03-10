import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { login, guestLogin } from '../services/api';
import { FiUser, FiLock, FiEye, FiEyeOff, FiAlertCircle, FiZap, FiHome } from 'react-icons/fi';
import './Auth.css';

// PhishGuard triangle SVG logo
const PGLogo = () => (
  <svg width="46" height="46" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="lg1-bg" x1="0" y1="0" x2="100" y2="100" gradientUnits="userSpaceOnUse">
        <stop stopColor="#1e1b35"/>
        <stop offset="1" stopColor="#16113a"/>
      </linearGradient>
      <linearGradient id="lg1-shield" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#7c3aed"/>
        <stop offset="100%" stopColor="#4facfe"/>
      </linearGradient>
      <radialGradient id="lg1-glow" cx="50%" cy="40%" r="55%">
        <stop offset="0%" stopColor="#7c3aed" stopOpacity="0.22"/>
        <stop offset="100%" stopColor="#7c3aed" stopOpacity="0"/>
      </radialGradient>
    </defs>
    <rect width="100" height="100" rx="22" ry="22" fill="url(#lg1-bg)"/>
    <rect width="100" height="100" rx="22" ry="22" fill="url(#lg1-glow)"/>
    <path d="M50 14 L78 24 L78 50 C78 67 64 79 50 86 C36 79 22 67 22 50 L22 24 Z"
      fill="url(#lg1-shield)" opacity="0.16"/>
    <path d="M50 14 L78 24 L78 50 C78 67 64 79 50 86 C36 79 22 67 22 50 L22 24 Z"
      fill="none" stroke="url(#lg1-shield)" strokeWidth="2.2" strokeLinejoin="round"/>
    <path d="M50 30 L50 56 Q50 65 43 65 Q36 65 36 57 Q36 52 40 50"
      fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" opacity="0.9"/>
    <path d="M40 50 L37 53" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" opacity="0.9"/>
    <circle cx="50" cy="29" r="2.5" fill="none" stroke="white" strokeWidth="2" opacity="0.85"/>
    <line x1="35" y1="37" x2="58" y2="64" stroke="#ef4444" strokeWidth="3" strokeLinecap="round" opacity="0.9"/>
    <circle cx="63" cy="58" r="2" fill="#4facfe" opacity="0.7"/>
    <circle cx="70" cy="50" r="1.5" fill="#00f2fe" opacity="0.55"/>
    <circle cx="68" cy="65" r="1.5" fill="#a78bfa" opacity="0.55"/>
    <line x1="63" y1="58" x2="70" y2="50" stroke="#4facfe" strokeWidth="0.8" opacity="0.4"/>
    <line x1="63" y1="58" x2="68" y2="65" stroke="#a78bfa" strokeWidth="0.8" opacity="0.4"/>
  </svg>
);


const Login = () => {
  const [formData, setFormData] = useState({ identifier: '', password: '' });
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  // Prevents Chrome autofill from pre-filling fields on page load.
  // readOnly is removed on first focus so the user can type normally.
  const [readOnly, setReadOnly] = useState(true);
  const navigate = useNavigate();

  const { identifier, password } = formData;
  const onChange = (e) => { setFormData({ ...formData, [e.target.name]: e.target.value }); setError(''); };

  const onSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const data = await login(formData);
      if (data.user.role === 'Security Analyst') navigate('/admin-dashboard');
      else navigate('/user-portal');
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid credentials. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleGuestLogin = async () => {
    setLoading(true);
    setError('');
    try {
      await guestLogin();
      navigate('/user-portal');
    } catch {
      setError('Guest login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-box">
        {/* Home button — inside card, top-left */}
        <div className="auth-box-top">
          <button className="auth-home-btn" onClick={() => navigate('/')}>
            <FiHome size={13} /> Home
          </button>
        </div>

        {/* Logo */}
        <div className="auth-logo">
          <div className="auth-logo-icon"><PGLogo /></div>
        </div>

        <div className="auth-header">
          <h2>Welcome Back</h2>
          <p>Sign in to continue to PhishGuard AI</p>
        </div>

        {error && (
          <div className="auth-error">
            <FiAlertCircle size={16} />
            {error}
          </div>
        )}

        <form className="auth-form" onSubmit={onSubmit}>
          {/* Hidden dummy inputs — defeats Chrome autofill credential mapping */}
          <input type="text"     name="fake_username" style={{ display: 'none' }} readOnly tabIndex={-1} />
          <input type="password" name="fake_password"  style={{ display: 'none' }} readOnly tabIndex={-1} />

          <div className="form-group">
            <label>Email or Username</label>
            <div className="input-wrapper">
              <FiUser className="input-icon" />
              <input
                type="text"
                name="identifier"
                value={identifier}
                onChange={onChange}
                onFocus={() => setReadOnly(false)}
                placeholder="you@company.com or yourUsername"
                autoComplete="off"
                readOnly={readOnly}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label>Password</label>
            <div className="input-wrapper">
              <FiLock className="input-icon" />
              <input
                type={showPass ? 'text' : 'password'}
                name="password"
                value={password}
                onChange={onChange}
                onFocus={() => setReadOnly(false)}
                placeholder="Enter your password"
                autoComplete="new-password"
                readOnly={readOnly}
                required
              />
              <button type="button" className="pass-toggle" onClick={() => setShowPass(!showPass)}>
                {showPass ? <FiEyeOff /> : <FiEye />}
              </button>
            </div>
          </div>

          <button type="submit" className="btn-auth" disabled={loading}>
            {loading ? 'Signing in…' : 'Log In'}
          </button>

          <div className="auth-divider">or</div>

          <button type="button" className="btn-guest" onClick={handleGuestLogin} disabled={loading}>
            <FiZap size={14} /> Continue as Guest (Demo)
          </button>
        </form>

        <div className="auth-footer">
          <p>Don't have an account? <Link to="/register">Sign Up</Link></p>
        </div>
      </div>
    </div>
  );
};

export default Login;