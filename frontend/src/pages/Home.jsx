import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { login, guestLogin, getGlobalStats } from '../services/api';
import { FaShieldAlt, FaBrain, FaGlobe } from 'react-icons/fa';
import { FiArrowRight, FiZap } from 'react-icons/fi';
import './Home.css';

// PhishGuard SVG Logo
const PGLogo = () => (
  <svg width="52" height="52" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="hNav-bg" x1="0" y1="0" x2="100" y2="100" gradientUnits="userSpaceOnUse">
        <stop stopColor="#1e1b35"/>
        <stop offset="1" stopColor="#16113a"/>
      </linearGradient>
      <linearGradient id="hNav-shield" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#7c3aed"/>
        <stop offset="100%" stopColor="#4facfe"/>
      </linearGradient>
      <radialGradient id="hNav-glow" cx="50%" cy="40%" r="55%">
        <stop offset="0%" stopColor="#7c3aed" stopOpacity="0.22"/>
        <stop offset="100%" stopColor="#7c3aed" stopOpacity="0"/>
      </radialGradient>
    </defs>
    <rect width="100" height="100" rx="22" ry="22" fill="url(#hNav-bg)"/>
    <rect width="100" height="100" rx="22" ry="22" fill="url(#hNav-glow)"/>
    <path d="M50 14 L78 24 L78 50 C78 67 64 79 50 86 C36 79 22 67 22 50 L22 24 Z"
      fill="url(#hNav-shield)" opacity="0.16"/>
    <path d="M50 14 L78 24 L78 50 C78 67 64 79 50 86 C36 79 22 67 22 50 L22 24 Z"
      fill="none" stroke="url(#hNav-shield)" strokeWidth="2.2" strokeLinejoin="round"/>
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

// Animated counter hook
const useCounter = (target, duration = 1800) => {
  const [count, setCount] = useState(0);
  useEffect(() => {
    let start = 0;
    const step = Math.ceil(target / (duration / 16));
    const timer = setInterval(() => {
      start += step;
      if (start >= target) { setCount(target); clearInterval(timer); }
      else setCount(start);
    }, 16);
    return () => clearInterval(timer);
  }, [target, duration]);
  return count;
};

const StatItem = ({ value, suffix, label }) => {
  const count = useCounter(value);
  return (
    <div className="stat-item">
      <div className="stat-value">{count.toLocaleString()}{suffix}</div>
      <div className="stat-label">{label}</div>
    </div>
  );
};

const Home = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    totalScans: 0,
    detectionAccuracy: 98,
    threatsBlocked: 0,
    avgScanTime: 0.3
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Fetch real-time stats
    const fetchStats = async () => {
      try {
        const data = await getGlobalStats();
        setStats(data);
      } catch (error) {
        console.error('Failed to fetch stats:', error);
        // Keep default stats if fetch fails
      } finally {
        setLoading(false);
      }
    };

    fetchStats();

    // Auto-refresh stats every 60 seconds
    const interval = setInterval(fetchStats, 60000);

    return () => clearInterval(interval);
  }, []);

  const handleGuestAccess = async () => {
    try { await guestLogin(); navigate('/user-portal'); }
    catch { alert('Guest Login Failed. Please try again.'); }
  };

  return (
    <div className="home-container">
      {/* Navbar */}
      <nav className="navbar" style={{ justifyContent: 'center' }}>
        <div className="logo">
          <PGLogo />
          <span className="logo-text">PhishGuard</span>
        </div>
      </nav>

      {/* Hero */}
      <main className="hero-section">
        {/* Pill badge */}
        <div className="hero-badge">
          <FiZap size={12} style={{ color: '#4facfe' }} />
          <span>AI-Powered Threat Detection</span>
        </div>

        <h1 className="hero-title">
          Stop Phishing Attacks<br />
          <span className="gradient-text">Before They Land</span>
        </h1>
        <p className="hero-subtitle">
          Multi-layer threat intelligence with real-time ML analysis, network forensics,
          and explainable AI. Protect your organization in seconds.
        </p>

        <div className="hero-buttons">
          <button className="btn-primary" onClick={() => navigate('/login')} style={{ minWidth: 170, justifyContent: 'center' }}>
            Log In <FiArrowRight size={14} style={{ marginLeft: 6, verticalAlign: 'middle' }} />
          </button>
          <button className="btn-primary" onClick={() => navigate('/register')} style={{ minWidth: 170, justifyContent: 'center' }}>
            Get Started <FiArrowRight size={14} style={{ marginLeft: 6, verticalAlign: 'middle' }} />
          </button>
          <button className="btn-secondary" onClick={handleGuestAccess} style={{ minWidth: 170, justifyContent: 'center' }}>
            <FiZap size={14} style={{ marginRight: 6, verticalAlign: 'middle' }} />
            Guest Scan
          </button>
        </div>

        {/* Animated stats bar */}
        <div className="stats-bar">
          <StatItem value={stats.totalScans} suffix="+" label="Emails Scanned" />
          <div className="stats-divider" />
          <StatItem value={stats.detectionAccuracy} suffix="%" label="Detection Accuracy" />
          <div className="stats-divider" />
          <StatItem value={stats.threatsBlocked} suffix="+" label="Threats Blocked" />
          <div className="stats-divider" />
          <StatItem value={stats.avgScanTime} suffix="s" label="Avg. Scan Time" />
        </div>

        {/* Feature cards */}
        <div className="features-grid">
          <div className="feature-card">
            <div className="icon-wrapper icon-blue">
              <FaShieldAlt className="feature-icon" />
            </div>
            <h3>Real-Time Detection</h3>
            <p>ML-powered analysis with 95%+ accuracy detecting polymorphic phishing attempts as they arrive.</p>
            <div className="card-tag">Live Analysis</div>
          </div>

          <div className="feature-card">
            <div className="icon-wrapper icon-pink">
              <FaBrain className="feature-icon" />
            </div>
            <h3>Explainable AI</h3>
            <p>Understand exactly why emails are flagged — plain-English reasoning backed by evidence.</p>
            <div className="card-tag">XAI Engine</div>
          </div>

          <div className="feature-card">
            <div className="icon-wrapper icon-purple">
              <FaGlobe className="feature-icon" />
            </div>
            <h3>Threat Intelligence</h3>
            <p>Correlate with global threat feeds and IP reputation databases for full network visibility.</p>
            <div className="card-tag">XDR Integration</div>
          </div>
        </div>
      </main>

      <footer className="project-footer">
        <div className="footer-inner">
          {/* Team */}
          <div className="footer-col">
            <h4>Project Team</h4>
            <ul>
              <li>Prashant M. Shrimali <span className="enroll">(23012021071)</span></li>
              <li>Nikunj C. Dafda <span className="enroll">(23012021005)</span></li>
              <li>Shivani R. Pillai <span className="enroll">(23012021045)</span></li>
              <li>Dhruv M. Patel <span className="enroll">(23012021033)</span></li>
            </ul>
          </div>

          {/* Guide */}
          <div className="footer-col">
            <h4>Project Guide</h4>
            <p>Prof. Nishi Patwa</p>
            <h4 style={{ marginTop: 18 }}>Program</h4>
            <p>B.Tech — Semester VI</p>
            <p>Information Technology</p>
            <p>Jan–Feb 2026</p>
          </div>

          {/* University */}
          <div className="footer-col">
            <h4>Submitted To</h4>
            <p>Dept. of Information Technology</p>
            <p><strong>U. V. Patel College of Engineering</strong></p>
            <p>Ganpat University, Mehsana — 384012</p>
          </div>
        </div>

        <div className="footer-copyright">
          © 2026 PhishGuard — Capstone Project. All rights reserved.
        </div>
      </footer>
    </div>
  );
};

export default Home;
