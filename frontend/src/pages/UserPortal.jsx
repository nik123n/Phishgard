import { useState, useEffect, useRef }  from 'react';
import { useNavigate } from 'react-router-dom';
import { logout, scanText, scanFile, checkIp } from '../services/api';
import { generateReport } from '../services/reportGenerator';
import {
  FiSearch, FiAlertTriangle, FiCheckCircle, FiUpload,
  FiType, FiWifi, FiShield, FiZap, FiX, FiClock,
  FiFileText, FiDownload, FiAlertCircle, FiCheckSquare,
  FiLoader, FiRadio
} from 'react-icons/fi';
import Navbar from '../components/Navbar';
import ForensicHighlighter from '../components/ForensicHighlighter';
import '../App.css';
import './UserPortal.css';

/* ── 3-step progress stepper ──────────────────────────── */
const STEPS = ['Parsing Email', 'AI Analysis', 'Network Check'];

const Stepper = ({ step }) => (
  <div className="scan-stepper">
    {STEPS.map((label, i) => {
      const done    = i < step;
      const current = i === step;
      return (
        <div key={label} className={`step-item ${done ? 'done' : ''} ${current ? 'current' : ''}`}>
          <div className="step-circle">
            {done ? <FiCheckSquare size={14}/> : current ? <span className="step-spinner"/> : <span>{i + 1}</span>}
          </div>
          <span className="step-label">{label}</span>
          {i < STEPS.length - 1 && <div className={`step-line ${done ? 'done' : ''}`}/>}
        </div>
      );
    })}
  </div>
);

/* ── IP Status badge ─────────────────────────────────── */
const IpStatusBadge = ({ status, ip, threatType, threatLevel, threatSource }) => {
  if (!ip) return null;
  const configs = {
    blocked: { icon: <FiAlertCircle size={14}/>, label: `Blocked — ${threatType || 'Threat'} (${threatLevel})`, color: '#ef4444', bg: 'rgba(239,68,68,0.1)', border: 'rgba(239,68,68,0.25)' },
    safe:    { icon: <FiCheckCircle size={14}/>, label: 'Verified Safe',                                         color: '#22c55e', bg: 'rgba(34,197,94,0.1)',  border: 'rgba(34,197,94,0.25)'  },
    unknown: { icon: <FiAlertTriangle size={14}/>, label: 'Not in threat database — unverified',                color: '#f59e0b', bg: 'rgba(245,158,11,0.1)', border: 'rgba(245,158,11,0.25)' },
  };
  const c = configs[status] || configs.unknown;
  return (
    <div className="ip-status-row" style={{ background: c.bg, borderColor: c.border }}>
      <FiWifi size={13} style={{ color: '#7c6aaa', flexShrink: 0 }}/>
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: '0.75rem', color: '#9987c8', marginBottom: 2 }}>Network Intelligence</div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <code style={{ fontSize: '0.82rem', color: '#e9d5ff', background: 'rgba(139,92,246,0.12)', padding: '1px 7px', borderRadius: 4 }}>{ip}</code>
          <span style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: '0.8rem', color: c.color, fontWeight: 600 }}>
            {c.icon} {c.label}
          </span>
        </div>
        {threatSource && <div style={{ fontSize: '0.72rem', color: '#7c6aaa', marginTop: 3 }}>Source: {threatSource}</div>}
      </div>
    </div>
  );
};

/* ── Main Component ──────────────────────────────────── */
const UserPortal = () => {
  const navigate       = useNavigate();
  const [analysisType, setAnalysisType] = useState('paste');
  const [emailText,    setEmailText]    = useState('');
  const [senderIp,     setSenderIp]     = useState('');
  const [file,         setFile]         = useState(null);
  const [result,       setResult]       = useState(null);
  const [loading,      setLoading]      = useState(false);
  const [scanStep,     setScanStep]     = useState(0);
  const [error,        setError]        = useState(null);
  const [pythonDown,   setPythonDown]   = useState(false);
  const [ipCheckResult, setIpCheckResult] = useState(null);
  const [ipCheckLoading, setIpCheckLoading] = useState(false);
  const [ipCheckError, setIpCheckError] = useState(null);

  const stepTimers = useRef([]);

  const clearTimers = () => stepTimers.current.forEach(t => clearTimeout(t));

  const handleAnalyze = async () => {
    setLoading(true);
    setResult(null);
    setError(null);
    setPythonDown(false);
    setScanStep(0);
    clearTimers();

    // Animate steps
    stepTimers.current.push(setTimeout(() => setScanStep(1), 1000));
    stepTimers.current.push(setTimeout(() => setScanStep(2), 2200));

    try {
      let data;
      if (analysisType === 'upload') {
        if (!file) { setLoading(false); setError('Please select a .eml file first.'); return; }
        data = await scanFile(file, senderIp);
      } else {
        if (!emailText.trim()) { setLoading(false); setError('Please paste some email content first.'); return; }
        data = await scanText(emailText, senderIp);
      }

      if (data.pythonOffline) {
        setPythonDown(true);
        setLoading(false);
        return;
      }

      setResult(data);
    } catch (err) {
      if (err.response?.data?.pythonOffline) {
        setPythonDown(true);
      } else {
        setError(err.response?.data?.message || 'Failed to analyse. Is the backend running?');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => () => clearTimers(), []);

  // ── Standalone IP check ──────────────────────────────
  const handleCheckIp = async () => {
    if (!senderIp.trim()) { setIpCheckError('Enter an IP address first.'); return; }
    setIpCheckLoading(true);
    setIpCheckResult(null);
    setIpCheckError(null);
    try {
      const data = await checkIp(senderIp.trim());
      setIpCheckResult(data);
    } catch (err) {
      setIpCheckError(err.response?.data?.message || 'IP lookup failed.');
    } finally {
      setIpCheckLoading(false);
    }
  };

  const isPhishing = result?.result === 'Phishing';

  const scoreDisplay = (score, safe) => ({
    label: safe ? 'Safety Confidence' : 'Phishing Risk',
    value: safe ? (100 - score).toFixed(1) : score.toFixed(1),
    color: safe ? '#22c55e' : '#ef4444',
    bg:    safe ? 'rgba(34,197,94,0.75)' : 'rgba(239,68,68,0.75)',
  });

  const contentDisplay = result ? scoreDisplay(result.content_score, result.content_score <= 50) : null;
  const networkDisplay = result ? scoreDisplay(result.network_score, result.network_score <= 50) : null;

  return (
    <div className="pg-page">
      <Navbar
        links={[
          { label: 'Dashboard', path: '/user-portal' },
          { label: 'History',   path: '/history',     icon: <FiClock size={13}/> },
          { label: 'Profile',   path: '/profile',     icon: <FiSearch size={13}/> },
        ]}
        role="End User"
      />

      <div className="portal-body">
        <div className="portal-header">
          <h1 className="portal-title">Email Analysis</h1>
          <p className="portal-subtitle">Paste email content or upload an .eml file for instant AI-powered phishing detection.</p>
        </div>

        {/* Python offline banner */}
        {pythonDown && (
          <div className="pg-alert pg-alert-warning" style={{ marginBottom: 20 }}>
            <FiAlertCircle size={16}/>
            <strong>AI Service Offline.</strong> Start the Python Flask server on port 5001 and try again.
            <button onClick={() => setPythonDown(false)} style={{ marginLeft: 'auto', background: 'none', border: 'none', color: '#fbbf24', cursor: 'pointer' }}><FiX size={14}/></button>
          </div>
        )}

        <div className="portal-card">
          {/* Mode tabs */}
          <div className="mode-tabs">
            <button className={`mode-tab ${analysisType === 'paste' ? 'active' : ''}`} onClick={() => setAnalysisType('paste')}>
              <FiType size={14}/> Paste Text
            </button>
            <button className={`mode-tab ${analysisType === 'upload' ? 'active' : ''}`} onClick={() => setAnalysisType('upload')}>
              <FiUpload size={14}/> Upload .eml
            </button>
          </div>

          {/* Input */}
          <div className="input-zone">
            {analysisType === 'paste' ? (
              <textarea
                className="email-textarea"
                value={emailText}
                onChange={e => setEmailText(e.target.value)}
                placeholder="Paste the suspicious email content here — including headers if available…"
              />
            ) : (
              <div className="upload-zone">
                <FiUpload size={28} style={{ color: '#a78bfa', marginBottom: 10 }}/>
                <p style={{ color: '#9987c8', marginBottom: 12, fontSize: '0.88rem' }}>
                  Select an <strong style={{ color: '#e9d5ff' }}>.eml</strong> file to scan headers & content
                </p>
                <input type="file" accept=".eml" id="eml-file" onChange={e => setFile(e.target.files[0])} style={{ display: 'none' }}/>
                <label htmlFor="eml-file" className="upload-btn">
                  {file ? `📎 ${file.name}` : 'Choose File'}
                </label>
              </div>
            )}
          </div>

          {/* Sender IP */}
          <div className="ip-row">
            <FiWifi size={14} style={{ color: '#7c6aaa', flexShrink: 0 }}/>
            <div style={{ flex: 1 }}>
              <label className="ip-label">Sender IP <span className="ip-optional">(optional — XDR multi-layer check)</span></label>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <input
                  type="text"
                  className="ip-input"
                  placeholder="e.g. 2.56.192.1 (try a real threat IP)"
                  value={senderIp}
                  onChange={e => { setSenderIp(e.target.value); setIpCheckResult(null); setIpCheckError(null); }}
                  style={{ flex: 1 }}
                />
                <button
                  className="check-ip-btn"
                  onClick={handleCheckIp}
                  disabled={ipCheckLoading}
                  title="Lookup this IP in the threat intelligence database"
                >
                  {ipCheckLoading
                    ? <><FiLoader size={13} className="spin-icon"/> Checking…</>
                    : <><FiRadio size={13}/> Check IP</>}
                </button>
              </div>
            </div>
          </div>

          {/* IP-only check result card */}
          {ipCheckError && (
            <div className="pg-alert pg-alert-danger" style={{ marginTop: 10 }}>
              <FiAlertTriangle size={14}/> {ipCheckError}
              <button onClick={() => setIpCheckError(null)} style={{ marginLeft: 'auto', background: 'none', border: 'none', color: '#fca5a5', cursor: 'pointer' }}><FiX size={12}/></button>
            </div>
          )}
          {ipCheckResult && (() => {
            const r = ipCheckResult;
            const statusColor = r.status === 'blocked' ? '#ef4444' : r.status === 'safe' ? '#22c55e' : '#f59e0b';
            const statusBg    = r.status === 'blocked' ? 'rgba(239,68,68,0.08)' : r.status === 'safe' ? 'rgba(34,197,94,0.08)' : 'rgba(245,158,11,0.08)';
            const statusIcon  = r.status === 'blocked' ? <FiAlertCircle size={15}/> : r.status === 'safe' ? <FiCheckCircle size={15}/> : <FiAlertTriangle size={15}/>;
            const statusLabel = r.status === 'blocked' ? 'BLOCKED — Known Threat' : r.status === 'safe' ? 'SAFE — Verified Clean' : 'UNKNOWN — Not in database';
            return (
              <div className="ip-check-card" style={{ borderColor: statusColor + '44', background: statusBg }}>
                <div className="ip-check-header">
                  <span style={{ color: statusColor, display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700 }}>
                    {statusIcon} {statusLabel}
                  </span>
                  <code className="ip-check-addr">{r.ip}</code>
                </div>
                {/* Network score bar */}
                <div className="ip-check-score-row">
                  <span>Network Score</span>
                  <span style={{ color: r.network_score > 50 ? '#ef4444' : '#22c55e', fontWeight: 700 }}>{r.network_score}%</span>
                </div>
                <div className="pg-progress-track" style={{ marginBottom: 12 }}>
                  <div className="pg-progress-fill" style={{ width: `${r.network_score}%`, background: r.network_score > 50 ? 'rgba(239,68,68,0.75)' : 'rgba(34,197,94,0.75)' }}/>
                </div>
                {/* Details table */}
                <div className="ip-check-details">
                  {r.threat_type  && <div><span>Threat Type</span>  <strong>{r.threat_type}</strong></div>}
                  {r.threat_level && <div><span>Threat Level</span> <strong style={{ color: statusColor }}>{r.threat_level}</strong></div>}
                  {r.source       && <div><span>Source</span>       <strong>{r.source}</strong></div>}
                  {r.last_seen    && <div><span>Last Seen</span>    <strong>{new Date(r.last_seen).toLocaleDateString()}</strong></div>}
                </div>
                {r.description && <p className="ip-check-desc">{r.description}</p>}
                {!r.found && <p className="ip-check-desc" style={{ color: '#f59e0b' }}>This IP has no recorded threat activity. It may still be suspicious.</p>}
              </div>
            );
          })()}

          {/* Error */}
          {error && (
            <div className="pg-alert pg-alert-danger" style={{ marginTop: 14 }}>
              <FiAlertTriangle size={15}/> {error}
              <button onClick={() => setError(null)} style={{ marginLeft: 'auto', background: 'none', border: 'none', color: '#fca5a5', cursor: 'pointer' }}><FiX size={13}/></button>
            </div>
          )}

          {/* Stepper (visible while loading) */}
          {loading && <Stepper step={scanStep}/>}

          {/* Analyse button */}
          <div style={{ display: 'flex', justifyContent: 'center', marginTop: 24 }}>
            <button className={`analyze-btn${loading ? ' loading' : ''}`} onClick={handleAnalyze} disabled={loading}>
              {loading ? <><span className="spinner"/> Analysing…</> : <><FiZap size={15}/> Analyse Email</>}
            </button>
          </div>
        </div>

        {/* Results */}
        {result && (
          <div className={`result-panel ${isPhishing ? 'result-phishing' : 'result-safe'}`}>
            {/* Verdict */}
            <div className="verdict-header">
              <div className={`verdict-icon ${isPhishing ? 'icon-danger' : 'icon-success'}`}>
                {isPhishing ? <FiAlertTriangle size={28}/> : <FiShield size={28}/>}
              </div>
              <div>
                <div className="verdict-label">Final Verdict</div>
                <div className={`verdict-value ${isPhishing ? 'text-danger' : 'text-success'}`}>{result.result}</div>
              </div>
              <div style={{ marginLeft: 'auto', display: 'flex', gap: 10, alignItems: 'center' }}>
                <div className={`verdict-badge ${isPhishing ? 'badge-danger' : 'badge-success'}`}>
                  {isPhishing ? '⚠ High Risk' : '✓ Clear'}
                </div>
                {/* PDF Download */}
                <button
                  className="pdf-btn"
                  onClick={() => generateReport(result, emailText, senderIp, file?.name)}
                  title="Download PDF Report"
                >
                  <FiDownload size={14}/> Report
                </button>
              </div>
            </div>

            {result.analysis && <p className="verdict-analysis">"{result.analysis}"</p>}

            <div className="pg-divider"/>

            {/* IP Status */}
            <IpStatusBadge
              status={result.ip_status}
              ip={result.extracted_meta?.sender_ip || senderIp}
              threatType={result.threat_type}
              threatLevel={result.threat_level}
              threatSource={result.threat_source}
            />

            {/* Score bars */}
            <div className="score-section">
              <h4 className="score-heading"><FiSearch size={13}/> Score Breakdown</h4>

              {contentDisplay && (
                <div className="score-row">
                  <div className="score-meta">
                    <span className="score-name">{contentDisplay.label} <span className="score-sub">(ML Model)</span></span>
                    <span className="score-pct" style={{ color: contentDisplay.color }}>{contentDisplay.value}%</span>
                  </div>
                  <div className="pg-progress-track">
                    <div className="pg-progress-fill" style={{ width: `${contentDisplay.value}%`, background: contentDisplay.bg }}/>
                  </div>
                </div>
              )}

              {networkDisplay && (
                <div className="score-row">
                  <div className="score-meta">
                    <span className="score-name">Network {networkDisplay.label} <span className="score-sub">(XDR)</span></span>
                    <span className="score-pct" style={{ color: networkDisplay.color }}>{networkDisplay.value}%</span>
                  </div>
                  <div className="pg-progress-track">
                    <div className="pg-progress-fill" style={{ width: `${networkDisplay.value}%`, background: networkDisplay.bg }}/>
                  </div>
                </div>
              )}
            </div>

            {/* Forensic alert */}
            {result.forensic_alert && (
              <div className="pg-alert pg-alert-danger" style={{ marginTop: 18 }}>
                <FiAlertTriangle size={15}/> {result.forensic_alert}
              </div>
            )}

            {/* Forensic keyword highlighting */}
            {result.analysis && (
              <div className="forensic-section">
                <h4 className="score-heading" style={{ marginTop: 18 }}>
                  <FiSearch size={13}/> Forensic Analysis
                </h4>
                <ForensicHighlighter text={result.analysis} />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default UserPortal;