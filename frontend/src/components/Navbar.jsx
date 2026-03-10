import { useNavigate, useLocation } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { logout } from '../services/api';
import {
  FiShield, FiClock, FiUser, FiLogOut, FiHome,
  FiGrid, FiWifi, FiWifiOff, FiChevronRight
} from 'react-icons/fi';
import './Navbar.css';

const PGLogo = () => (
  <svg width="30" height="30" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="nb-bg" x1="0" y1="0" x2="100" y2="100" gradientUnits="userSpaceOnUse">
        <stop stopColor="#1e1b35"/>
        <stop offset="1" stopColor="#16113a"/>
      </linearGradient>
      <linearGradient id="nb-shield" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#7c3aed"/>
        <stop offset="100%" stopColor="#4facfe"/>
      </linearGradient>
      <radialGradient id="nb-glow" cx="50%" cy="40%" r="55%">
        <stop offset="0%" stopColor="#7c3aed" stopOpacity="0.22"/>
        <stop offset="100%" stopColor="#7c3aed" stopOpacity="0"/>
      </radialGradient>
    </defs>
    <rect width="100" height="100" rx="22" ry="22" fill="url(#nb-bg)"/>
    <rect width="100" height="100" rx="22" ry="22" fill="url(#nb-glow)"/>
    {/* Shield fill */}
    <path d="M50 14 L78 24 L78 50 C78 67 64 79 50 86 C36 79 22 67 22 50 L22 24 Z"
      fill="url(#nb-shield)" opacity="0.16"/>
    {/* Shield outline */}
    <path d="M50 14 L78 24 L78 50 C78 67 64 79 50 86 C36 79 22 67 22 50 L22 24 Z"
      fill="none" stroke="url(#nb-shield)" strokeWidth="2.2" strokeLinejoin="round"/>
    {/* Hook */}
    <path d="M50 30 L50 56 Q50 65 43 65 Q36 65 36 57 Q36 52 40 50"
      fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" opacity="0.9"/>
    <path d="M40 50 L37 53" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" opacity="0.9"/>
    <circle cx="50" cy="29" r="2.5" fill="none" stroke="white" strokeWidth="2" opacity="0.85"/>
    {/* Slash */}
    <line x1="35" y1="37" x2="58" y2="64" stroke="#ef4444" strokeWidth="3" strokeLinecap="round" opacity="0.9"/>
    {/* AI dots */}
    <circle cx="63" cy="58" r="2" fill="#4facfe" opacity="0.7"/>
    <circle cx="70" cy="50" r="1.5" fill="#00f2fe" opacity="0.55"/>
    <circle cx="68" cy="65" r="1.5" fill="#a78bfa" opacity="0.55"/>
    <line x1="63" y1="58" x2="70" y2="50" stroke="#4facfe" strokeWidth="0.8" opacity="0.4"/>
    <line x1="63" y1="58" x2="68" y2="65" stroke="#a78bfa" strokeWidth="0.8" opacity="0.4"/>
  </svg>
);


const Navbar = ({ links = [], role }) => {
  const navigate  = useNavigate();
  const location  = useLocation();
  const [aiOnline, setAiOnline] = useState(null); // null=checking, true=up, false=down

  useEffect(() => {
    fetch('http://localhost:5000/api/scan/status')
      .then(r => setAiOnline(r.ok))
      .catch(() => setAiOnline(false));
  }, []);

  const handleLogout = () => { logout(); navigate('/login'); };

  const isActive = (path) => location.pathname === path;

  return (
    <nav className="pg-navbar">
      {/* ── Left: Logo ─────────────────────────────── */}
      <button className="pg-nav-logo" onClick={() => navigate('/')}>
        <PGLogo />
        <span className="logo-text">
          PhishGuard <span className="logo-accent">AI</span>
        </span>
      </button>

      {/* ── Center: Nav links ───────────────────────── */}
      <div className="pg-nav-center">
        <button
          className={`pg-nav-item${isActive('/') ? ' active' : ''}`}
          onClick={() => navigate('/')}
        >
          <FiHome size={15} /> Home
        </button>

        {links.map(({ label, path, icon, onClick }) => (
          <button
            key={label}
            className={`pg-nav-item${!onClick && isActive(path) ? ' active' : ''}`}
            onClick={onClick || (() => navigate(path))}
          >
            {icon && <span style={{ display: 'flex' }}>{icon}</span>}
            {label}
          </button>
        ))}
      </div>

      {/* ── Right: Status + Role + Logout ───────────── */}
      <div className="pg-nav-right">
        {/* AI Service status dot */}
        <div className="pg-service-status" title={aiOnline === null ? 'Checking AI service…' : aiOnline ? 'AI Service Online' : 'AI Service Offline'}>
          {aiOnline === null && <span className="status-dot pulsing" />}
          {aiOnline === true  && <><FiWifi size={13} className="status-icon online" /><span className="status-label online">AI Online</span></>}
          {aiOnline === false && <><FiWifiOff size={13} className="status-icon offline" /><span className="status-label offline">AI Offline</span></>}
        </div>

        {role && (
          <span className="pg-role-pill">
            <FiShield size={11} /> {role}
          </span>
        )}

        <button className="pg-nav-logout" onClick={handleLogout}>
          <FiLogOut size={14} /> Logout
        </button>
      </div>
    </nav>
  );
};

export default Navbar;
