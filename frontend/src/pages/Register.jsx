import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { register } from '../services/api';
import { FiUser, FiMail, FiLock, FiShield, FiEye, FiEyeOff, FiAlertCircle, FiCheckCircle, FiHome } from 'react-icons/fi';
import './Auth.css';

// PhishGuard triangle SVG logo
const PGLogo = () => (
  <svg width="46" height="46" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="lg2-bg" x1="0" y1="0" x2="100" y2="100" gradientUnits="userSpaceOnUse">
        <stop stopColor="#1e1b35"/>
        <stop offset="1" stopColor="#16113a"/>
      </linearGradient>
      <linearGradient id="lg2-shield" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#7c3aed"/>
        <stop offset="100%" stopColor="#4facfe"/>
      </linearGradient>
      <radialGradient id="lg2-glow" cx="50%" cy="40%" r="55%">
        <stop offset="0%" stopColor="#7c3aed" stopOpacity="0.22"/>
        <stop offset="100%" stopColor="#7c3aed" stopOpacity="0"/>
      </radialGradient>
    </defs>
    <rect width="100" height="100" rx="22" ry="22" fill="url(#lg2-bg)"/>
    <rect width="100" height="100" rx="22" ry="22" fill="url(#lg2-glow)"/>
    <path d="M50 14 L78 24 L78 50 C78 67 64 79 50 86 C36 79 22 67 22 50 L22 24 Z"
      fill="url(#lg2-shield)" opacity="0.16"/>
    <path d="M50 14 L78 24 L78 50 C78 67 64 79 50 86 C36 79 22 67 22 50 L22 24 Z"
      fill="none" stroke="url(#lg2-shield)" strokeWidth="2.2" strokeLinejoin="round"/>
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


// Simple password strength helper
const getStrength = (pw) => {
  if (!pw) return { label: '', color: '', width: 0 };
  let score = 0;
  if (pw.length >= 8) score++;
  if (/[A-Z]/.test(pw)) score++;
  if (/[0-9]/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  const map = [
    { label: 'Too short', color: '#ef4444', width: 20 },
    { label: 'Weak',      color: '#f59e0b', width: 40 },
    { label: 'Fair',      color: '#eab308', width: 60 },
    { label: 'Good',      color: '#22c55e', width: 80 },
    { label: 'Strong',    color: '#10b981', width: 100 },
  ];
  return map[Math.min(score, 4)];
};

const Register = () => {
  const [formData, setFormData] = useState({ username: '', email: '', password: '', role: 'End User' });
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const { username, email, password, role } = formData;
  const strength = getStrength(password);

  const onChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    setError('');
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');
    try {
      await register(formData);
      setSuccess('Registration successful! Redirecting to login…');
      setTimeout(() => navigate('/login'), 1800);
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed. Please try again.');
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
          <h2>Create Account</h2>
          <p>Join PhishGuard AI — advanced phishing protection</p>
        </div>

        {error && (
          <div className="auth-error">
            <FiAlertCircle size={16} />
            {error}
          </div>
        )}

        {success && (
          <div className="auth-error" style={{ background: 'rgba(34,197,94,0.1)', borderColor: 'rgba(34,197,94,0.3)', color: '#86efac' }}>
            <FiCheckCircle size={16} />
            {success}
          </div>
        )}

        <form className="auth-form" onSubmit={onSubmit}>
          <div className="form-group">
            <label>Username</label>
            <div className="input-wrapper">
              <FiUser className="input-icon" />
              <input type="text" name="username" value={username} placeholder="Choose a username"
                onChange={onChange} required />
            </div>
          </div>

          <div className="form-group">
            <label>Email Address</label>
            <div className="input-wrapper">
              <FiMail className="input-icon" />
              <input type="email" name="email" value={email} placeholder="you@company.com"
                onChange={onChange} required />
            </div>
          </div>

          <div className="form-group">
            <label>Password</label>
            <div className="input-wrapper">
              <FiLock className="input-icon" />
              <input type={showPass ? 'text' : 'password'} name="password" value={password}
                placeholder="Create a strong password" onChange={onChange} required />
              <button type="button" className="pass-toggle" onClick={() => setShowPass(!showPass)}>
                {showPass ? <FiEyeOff /> : <FiEye />}
              </button>
            </div>
            {/* Password strength bar */}
            {password && (
              <div style={{ marginTop: '8px' }}>
                <div style={{ height: '4px', background: 'rgba(255,255,255,0.07)', borderRadius: '2px', overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: `${strength.width}%`, background: strength.color, borderRadius: '2px', transition: 'width 0.3s, background 0.3s' }} />
                </div>
                <span style={{ fontSize: '0.75rem', color: strength.color, marginTop: '4px', display: 'block' }}>
                  {strength.label}
                </span>
              </div>
            )}
          </div>

          <div className="form-group">
            <label>Role</label>
            <div className="input-wrapper">
              <FiShield className="input-icon" />
              <select name="role" value={role} onChange={onChange}>
                <option value="End User">End User</option>
                <option value="Security Analyst">Security Analyst (Admin)</option>
              </select>
            </div>
          </div>

          <button type="submit" className="btn-auth" disabled={loading}>
            {loading ? 'Creating account…' : 'Create Account'}
          </button>
        </form>

        <div className="auth-footer">
          <p>Already have an account? <Link to="/login">Log In</Link></p>
        </div>
      </div>
    </div>
  );
};

export default Register;