import { useState, useEffect } from 'react';
import { FiBarChart2, FiAlertTriangle, FiShield, FiActivity, FiArrowUpRight, FiUsers, FiLock, FiCheckCircle } from 'react-icons/fi';
import { getAdminStats, getRecentAlerts, getAllUsers, getTrendData } from '../services/api';
import Navbar from '../components/Navbar';
import TrendChart from '../components/TrendChart';
import QuarantineBay from '../components/QuarantineBay';
import WhitelistManager from '../components/WhitelistManager';
import '../App.css';
import './AdminDashboard.css';

const AdminDashboard = () => {
  const [tab, setTab] = useState('dashboard'); // 'dashboard' | 'users' | 'quarantine' | 'whitelist'
  const [stats,  setStats]  = useState({ total: '…', phishing: '…', safe: '…' });
  const [alerts, setAlerts] = useState([]);
  const [users, setUsers] = useState([]);
  const [trendData, setTrendData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [usersLoading, setUsersLoading] = useState(false);
  const [currentTime, setCurrentTime] = useState(() => new Date().getTime());

  useEffect(() => {
    Promise.all([getAdminStats(), getRecentAlerts(), getTrendData()])
      .then(([s, a, t]) => {
        setStats(s);
        setAlerts(a.alerts || []);
        setTrendData(t.trend || []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
    
    // Auto-refresh trend data every 60 seconds
    const interval = setInterval(() => {
      getTrendData().then(t => setTrendData(t.trend || [])).catch(() => {});
    }, 60000);
    
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(new Date().getTime());
    }, 60000);

    return () => clearInterval(interval);
  }, []);

  // Fetch users when tab switches to 'users'
  useEffect(() => {
    const fetchUsers = async () => {
      setUsersLoading(true);
      try {
        const d = await getAllUsers();
        setUsers(d.users || []);
      } catch (err) {
        console.error('Failed to fetch users:', err);
      } finally {
        setUsersLoading(false);
      }
    };

    if (tab === 'users' && users.length === 0) {
      fetchUsers();
    }
  }, [tab, users.length]);

  const suspicious = 0;
  const phishingRate = stats.total && stats.total !== '…'
    ? ((stats.phishing / stats.total) * 100).toFixed(1)
    : '—';
  const safeRate = stats.total && stats.total !== '…'
    ? ((stats.safe / stats.total) * 100).toFixed(1)
    : '—';

  const statCards = [
    { label: 'Total Scans',      value: stats.total?.toLocaleString?.() ?? stats.total,   icon: <FiActivity />,      color: '#4facfe', bg: 'rgba(79,172,254,0.1)',  delta: 'All-time' },
    { label: 'Phishing Detected',value: stats.phishing?.toLocaleString?.() ?? stats.phishing, icon: <FiAlertTriangle />, color: '#ef4444', bg: 'rgba(239,68,68,0.1)',  delta: `${phishingRate}% of scans` },
    { label: 'Suspicious',       value: suspicious,                                          icon: <FiShield />,        color: '#f59e0b', bg: 'rgba(245,158,11,0.1)', delta: '—' },
    { label: 'Safe Emails',      value: stats.safe?.toLocaleString?.() ?? stats.safe,        icon: <FiBarChart2 />,    color: '#22c55e', bg: 'rgba(34,197,94,0.1)',  delta: `${safeRate}% of scans` },
  ];

  const fmtTime = (iso) => {
    if (!iso) return '—';
    const diff = Math.floor((currentTime - new Date(iso)) / 60000);
    if (diff < 1)  return 'Just now';
    if (diff < 60) return `${diff} min ago`;
    return `${Math.floor(diff / 60)} hr ago`;
  };

  const fmtDate = (iso) => {
    if (!iso) return '—';
    return new Date(iso).toLocaleDateString('en-IN', {
      day: '2-digit', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit'
    });
  };

  const roleBadge = (role) => {
    const colors = {
      'Security Analyst': { bg: 'rgba(124,58,237,0.15)', color: '#a78bfa' },
      'End User':         { bg: 'rgba(34,197,94,0.12)',  color: '#22c55e' },
    };
    const c = colors[role] || { bg: 'rgba(79,172,254,0.12)', color: '#4facfe' };
    return (
      <span style={{
        background: c.bg, color: c.color,
        padding: '3px 10px', borderRadius: 12,
        fontSize: '0.72rem', fontWeight: 700,
        textTransform: 'uppercase', letterSpacing: 0.5,
      }}>
        {role}
      </span>
    );
  };

  return (
    <div className="pg-page">
      <Navbar
        links={[
          { label: 'Dashboard', icon: <FiBarChart2 size={15} />, onClick: () => setTab('dashboard') },
          { label: 'Quarantine', icon: <FiLock size={15} />, onClick: () => setTab('quarantine') },
          { label: 'Whitelist', icon: <FiCheckCircle size={15} />, onClick: () => setTab('whitelist') },
          { label: 'Users',     icon: <FiUsers size={15} />,     onClick: () => setTab('users') },
        ]}
        role="Security Analyst"
      />

      <div className="admin-body">

        {/* ─── DASHBOARD TAB ─── */}
        {tab === 'dashboard' && (
          <>
            <div className="admin-page-header">
              <div>
                <h1 className="admin-title">Security Analytics</h1>
                <p className="admin-subtitle">Real-time phishing intelligence dashboard</p>
              </div>
              <div className="live-badge">
                <span className="live-dot" /> Live
              </div>
            </div>

            <div className="admin-stats-grid">
              {statCards.map((s) => (
                <div className="admin-stat-card" key={s.label} style={{ borderColor: `${s.color}22` }}>
                  <div className="stat-icon-wrap" style={{ background: s.bg, color: s.color }}>
                    {s.icon}
                  </div>
                  <div className="stat-info">
                    <div className="stat-card-number" style={{ color: s.color }}>
                      {loading ? '…' : s.value}
                    </div>
                    <div className="stat-card-label">{s.label}</div>
                    <div className="stat-card-delta">{s.delta}</div>
                  </div>
                </div>
              ))}
            </div>

            <div className="admin-grid-two">
              {/* Trend chart */}
              <div className="admin-section-card">
                <div className="section-card-header">
                  <h3><FiBarChart2 size={16} /> Phishing Trends — Last 7 Days</h3>
                  <span className="section-badge">Live</span>
                </div>
                <TrendChart data={trendData} />
              </div>

              {/* Recent Alerts */}
              <div className="admin-section-card">
                <div className="section-card-header">
                  <h3><FiAlertTriangle size={16} /> Recent Phishing Detections</h3>
                  <span className="section-badge">Live</span>
                </div>
                <div className="alerts-list">
                  {loading ? (
                    <div style={{ padding: '20px', color: '#5a6480', textAlign: 'center' }}>Loading…</div>
                  ) : alerts.length === 0 ? (
                    <div style={{ padding: '20px', color: '#5a6480', textAlign: 'center' }}>No phishing detections yet.</div>
                  ) : alerts.map((a, i) => (
                    <div className="alert-row" key={i} style={{ background: 'rgba(239,68,68,0.06)', borderColor: 'rgba(239,68,68,0.15)' }}>
                      <span className="alert-risk-badge" style={{ color: '#ef4444', background: 'rgba(239,68,68,0.12)' }}>HIGH</span>
                      <div className="alert-text">
                        <span className="alert-label">{a.subject || 'Phishing email detected'}</span>
                        <span className="alert-time">{fmtTime(a.scannedAt)} · {a.senderIp || 'Unknown IP'} · Score: {a.finalScore?.toFixed(1)}%</span>
                      </div>
                      <FiArrowUpRight size={14} style={{ color: '#ef4444', flexShrink: 0 }} />
                    </div>
                  ))}
                </div>

                <div className="pg-divider" style={{ marginTop: 'auto', marginBottom: 12 }} />
                <div className="breakdown-row">
                  <div className="breakdown-item">
                    <div style={{ color: '#ef4444', fontWeight: 800, fontSize: '1.2rem' }}>{phishingRate}%</div>
                    <div style={{ color: '#5a6480', fontSize: '0.72rem' }}>Phishing Rate</div>
                  </div>
                  <div className="breakdown-item">
                    <div style={{ color: '#f59e0b', fontWeight: 800, fontSize: '1.2rem' }}>—</div>
                    <div style={{ color: '#5a6480', fontSize: '0.72rem' }}>Suspicious Rate</div>
                  </div>
                  <div className="breakdown-item">
                    <div style={{ color: '#22c55e', fontWeight: 800, fontSize: '1.2rem' }}>{safeRate}%</div>
                    <div style={{ color: '#5a6480', fontSize: '0.72rem' }}>Safe Rate</div>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}

        {/* ─── QUARANTINE TAB ─── */}
        {tab === 'quarantine' && <QuarantineBay />}

        {/* ─── WHITELIST TAB ─── */}
        {tab === 'whitelist' && <WhitelistManager />}

        {/* ─── USERS TAB ─── */}
        {tab === 'users' && (
          <>
            <div className="admin-page-header">
              <div>
                <h1 className="admin-title">Registered Users</h1>
                <p className="admin-subtitle">
                  {usersLoading ? 'Loading…' : `${users.length} user${users.length !== 1 ? 's' : ''} registered`}
                </p>
              </div>
              <div className="live-badge">
                <FiUsers size={14} /> <span style={{ marginLeft: 6 }}>Directory</span>
              </div>
            </div>

            <div className="admin-section-card" style={{ marginTop: 8 }}>
              <div className="section-card-header">
                <h3><FiUsers size={16} /> User Directory</h3>
                <span className="section-badge">{users.length} Total</span>
              </div>

              {usersLoading ? (
                <div style={{ padding: 32, textAlign: 'center', color: '#5a6480' }}>Loading users…</div>
              ) : users.length === 0 ? (
                <div style={{ padding: 32, textAlign: 'center', color: '#5a6480' }}>No users found.</div>
              ) : (
                <div className="users-table-wrap">
                  <table className="users-table">
                    <thead>
                      <tr>
                        <th>#</th>
                        <th>Username</th>
                        <th>Email</th>
                        <th>Role</th>
                        <th>Registered</th>
                      </tr>
                    </thead>
                    <tbody>
                      {users.map((u, i) => (
                        <tr key={u._id}>
                          <td style={{ color: '#5a6480' }}>{i + 1}</td>
                          <td style={{ fontWeight: 600 }}>{u.username}</td>
                          <td>{u.email}</td>
                          <td>{roleBadge(u.role)}</td>
                          <td style={{ color: '#5a6480', fontSize: '0.82rem' }}>{fmtDate(u.createdAt)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default AdminDashboard;
