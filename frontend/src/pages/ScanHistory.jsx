import { useState, useEffect } from 'react';
import { FiClock, FiAlertTriangle, FiCheckCircle, FiSearch, FiChevronLeft, FiChevronRight, FiDownload, FiLock } from 'react-icons/fi';
import { getScanHistory } from '../services/api';
import { generateReport } from '../services/reportGenerator';
import Navbar from '../components/Navbar';
import '../App.css';
import './ScanHistory.css';

const VerdictBadge = ({ verdict, status }) => {
  if (status === 'QUARANTINED') {
    return (
      <span className="verdict-pill pill-quarantine">
        <FiLock size={11} /> Quarantined
      </span>
    );
  }
  return (
    <span className={`verdict-pill ${verdict === 'Phishing' ? 'pill-danger' : 'pill-safe'}`}>
      {verdict === 'Phishing' ? <FiAlertTriangle size={11} /> : <FiCheckCircle size={11} />} {verdict}
    </span>
  );
};

const IpChip = ({ status, ip }) => {
  if (!ip) return <span className="ip-chip chip-none">—</span>;
  const cls = status === 'blocked' ? 'chip-blocked' : status === 'safe' ? 'chip-safe' : 'chip-unknown';
  return <span className={`ip-chip ${cls}`}>{ip}</span>;
};

const ScanHistory = () => {
  const [records, setRecords]   = useState([]);
  const [total,   setTotal]     = useState(0);
  const [page,    setPage]      = useState(1);
  const [pages,   setPages]     = useState(1);
  const [loading, setLoading]   = useState(true);
  const [search,  setSearch]    = useState('');
  const [filter,  setFilter]    = useState('all'); // all | phishing | safe

  useEffect(() => {
    const fetchHistory = async () => {
      setLoading(true);
      try {
        const d = await getScanHistory(page);
        setRecords(d.records);
        setTotal(d.total);
        setPages(d.pages);
      } catch {
        // Keep the current table state if history cannot be loaded.
      } finally {
        setLoading(false);
      }
    };

    fetchHistory();
  }, [page]);

  const filtered = records.filter(r => {
    const matchSearch = !search || r.subject?.toLowerCase().includes(search.toLowerCase()) || r.senderIp?.includes(search);
    const matchFilter = filter === 'all' || r.verdict?.toLowerCase() === filter;
    return matchSearch && matchFilter;
  });

  const fmt = (iso) => {
    const d = new Date(iso);
    return d.toLocaleDateString() + ' ' + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="pg-page">
      <Navbar
        links={[
          { label: 'Dashboard', path: '/user-portal' },
          { label: 'History',   path: '/history', icon: <FiClock size={13}/> },
          { label: 'Profile',   path: '/profile' },
        ]}
        role="End User"
      />

      <div className="history-body">
        <div className="history-header">
          <div>
            <h1 className="history-title">Scan History</h1>
            <p className="history-subtitle">All {total} email scans performed on your account.</p>
          </div>
        </div>

        {/* Controls */}
        <div className="history-controls">
          <div className="history-search-wrap">
            <FiSearch size={14} className="search-icon" />
            <input
              type="text"
              className="history-search"
              placeholder="Search by subject or IP…"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <div className="filter-tabs">
            {['all', 'phishing', 'safe'].map(f => (
              <button key={f} className={`filter-tab ${filter === f ? 'active' : ''}`} onClick={() => setFilter(f)}>
                {f.charAt(0).toUpperCase() + f.slice(1)}
              </button>
            ))}
          </div>
        </div>

        {/* Table */}
        <div className="history-card">
          {loading ? (
            <div className="history-loading">
              <span className="step-spinner" style={{ width: 22, height: 22 }}/>
              <span style={{ marginLeft: 12, color: '#7c6aaa' }}>Loading history…</span>
            </div>
          ) : filtered.length === 0 ? (
            <div className="history-empty">
              <FiClock size={36} style={{ color: '#3d4566', marginBottom: 12 }} />
              <p>No scan records found.{search ? ' Try a different search.' : ' Run an analysis to get started.'}</p>
            </div>
          ) : (
            <table className="history-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Subject</th>
                  <th>Sender IP</th>
                  <th>Verdict</th>
                  <th>Score</th>
                  <th>IP Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(r => (
                  <tr key={r._id} className={r.verdict === 'Phishing' ? 'row-phishing' : ''}>
                    <td className="td-date">{fmt(r.scannedAt)}</td>
                    <td className="td-subject">{r.subject || '—'}</td>
                    <td>{r.senderIp || '—'}</td>
                    <td><VerdictBadge verdict={r.verdict} status={r.status} /></td>
                    <td className={`td-score ${r.finalScore > 50 ? 'score-high' : 'score-low'}`}>
                      {r.finalScore?.toFixed(1)}%
                    </td>
                    <td><IpChip status={r.ipStatus} ip={r.senderIp} /></td>
                    <td>
                      <button
                        className="pdf-btn-sm"
                        title="Download Report"
                        onClick={() => generateReport(
                          { result: r.verdict, final_score: r.finalScore, content_score: r.contentScore, network_score: r.networkScore, ip_status: r.ipStatus, threat_type: r.threatType, threat_level: r.threatLevel, threat_source: r.threatSource, analysis: r.analysisText, forensic_alert: r.forensicAlert, extracted_meta: { subject: r.subject, sender_ip: r.senderIp } },
                          '', r.senderIp
                        )}
                      >
                        <FiDownload size={13} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Pagination */}
        {pages > 1 && (
          <div className="pagination">
            <button className="page-btn" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>
              <FiChevronLeft size={16} />
            </button>
            <span className="page-info">Page {page} of {pages}</span>
            <button className="page-btn" onClick={() => setPage(p => Math.min(pages, p + 1))} disabled={page === pages}>
              <FiChevronRight size={16} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default ScanHistory;
