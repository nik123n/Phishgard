import React, { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import './QuarantineBay.css';

const QuarantineBay = () => {
  const [quarantined, setQuarantined] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedEmail, setSelectedEmail] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [toast, setToast] = useState(null);
  const [addToWhitelist, setAddToWhitelist] = useState(false);

  const showToast = useCallback((message, type) => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  }, []);

  const fetchQuarantineQueue = useCallback(async () => {
    try {
      setLoading(true);
      const user = JSON.parse(localStorage.getItem('user'));
      const response = await axios.get('http://localhost:5000/api/admin/quarantine', {
        headers: { Authorization: `Bearer ${user.token}` }
      });
      setQuarantined(response.data.records || []);
    } catch (error) {
      console.error('Failed to fetch quarantine queue:', error);
      showToast('Failed to load quarantine queue', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchQuarantineQueue();
  }, [fetchQuarantineQueue]);

  const handleRowClick = (email) => {
    setSelectedEmail(email);
    setShowModal(true);
  };

  const handleRelease = async (id) => {
    try {
      const user = JSON.parse(localStorage.getItem('user'));
      await axios.post(
        `http://localhost:5000/api/admin/quarantine/${id}/release`,
        { addToWhitelist },
        { headers: { Authorization: `Bearer ${user.token}` } }
      );
      const message = addToWhitelist
        ? 'Email released, marked as safe, and sender whitelisted'
        : 'Email released and marked as safe';
      showToast(message, 'success');
      setShowModal(false);
      setAddToWhitelist(false);
      fetchQuarantineQueue();
    } catch (error) {
      console.error('Failed to release email:', error);
      showToast('Failed to release email', 'error');
    }
  };

  const handleConfirm = async (id) => {
    try {
      const user = JSON.parse(localStorage.getItem('user'));
      await axios.post(
        `http://localhost:5000/api/admin/quarantine/${id}/confirm`,
        {},
        { headers: { Authorization: `Bearer ${user.token}` } }
      );
      showToast('Threat confirmed and marked as phishing', 'success');
      setShowModal(false);
      fetchQuarantineQueue();
    } catch (error) {
      console.error('Failed to confirm threat:', error);
      showToast('Failed to confirm threat', 'error');
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString();
  };

  const getQuarantineReasonBadge = (reason, isWhitelisted) => {
    if (reason === 'WHITELISTED_SENDER' || isWhitelisted) {
      return (
        <span className="quarantine-reason-badge whitelisted">
          Whitelisted Sender
        </span>
      );
    } else if (reason === 'HIGH_SCORE') {
      return (
        <span className="quarantine-reason-badge high-score">
          High Risk Score
        </span>
      );
    }
    return null;
  };

  if (loading) {
    return <div className="quarantine-loading">Loading quarantine queue...</div>;
  }

  return (
    <div className="quarantine-bay">
      <div className="quarantine-header">
        <h2>Quarantine Bay</h2>
        <p className="quarantine-subtitle">
          Review emails flagged for manual inspection ({quarantined.length} pending)
        </p>
      </div>

      {quarantined.length === 0 ? (
        <div className="quarantine-empty">
          <p>No emails in quarantine</p>
        </div>
      ) : (
        <div className="quarantine-table-container">
          <table className="quarantine-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Sender</th>
                <th>Subject</th>
                <th>AI Score</th>
                <th>Reason</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {quarantined.map((email) => (
                <tr key={email._id} onClick={() => handleRowClick(email)} className="quarantine-row">
                  <td>{formatDate(email.scannedAt)}</td>
                  <td>{email.senderEmail || email.senderIp || 'Unknown'}</td>
                  <td>{email.subject}</td>
                  <td>
                    <span className="score-badge">{email.aiScore || email.finalScore}%</span>
                  </td>
                  <td>
                    {getQuarantineReasonBadge(email.quarantineReason, email.isWhitelistedSender)}
                  </td>
                  <td onClick={(e) => e.stopPropagation()}>
                    <button
                      className="btn-release"
                      onClick={() => handleRelease(email._id)}
                    >
                      Release
                    </button>
                    <button
                      className="btn-confirm"
                      onClick={() => handleConfirm(email._id)}
                    >
                      Confirm Threat
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showModal && selectedEmail && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Email Details</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="detail-row">
                <strong>Subject:</strong>
                <span>{selectedEmail.subject}</span>
              </div>
              <div className="detail-row">
                <strong>Sender:</strong>
                <span>{selectedEmail.senderEmail || 'Unknown'}</span>
              </div>
              <div className="detail-row">
                <strong>Sender IP:</strong>
                <span>{selectedEmail.senderIp || 'N/A'}</span>
              </div>
              <div className="detail-row">
                <strong>AI Score:</strong>
                <span className="score-badge">{selectedEmail.aiScore || selectedEmail.finalScore}%</span>
              </div>
              <div className="detail-row">
                <strong>Quarantine Reason:</strong>
                {getQuarantineReasonBadge(selectedEmail.quarantineReason, selectedEmail.isWhitelistedSender)}
              </div>
              {selectedEmail.isWhitelistedSender && (
                <div className="detail-alert">
                  ⚠️ <strong>Account Compromise Alert:</strong> This email is from a whitelisted sender but was flagged as phishing.
                  The sender's account may have been compromised. Verify with the sender through alternate channels before releasing.
                </div>
              )}
              <div className="detail-row">
                <strong>Scanned At:</strong>
                <span>{formatDate(selectedEmail.scannedAt)}</span>
              </div>
              <div className="detail-section">
                <strong>Email Body:</strong>
                <div className="email-body">
                  {selectedEmail.bodyText || selectedEmail.analysisText || 'No content available'}
                </div>
              </div>
            </div>
            <div className="modal-footer">
              {selectedEmail.senderEmail && !selectedEmail.isWhitelistedSender && (
                <label className="whitelist-checkbox">
                  <input
                    type="checkbox"
                    checked={addToWhitelist}
                    onChange={(e) => setAddToWhitelist(e.target.checked)}
                  />
                  <span>Add sender domain to whitelist</span>
                </label>
              )}
              <button
                className="btn-release"
                onClick={() => handleRelease(selectedEmail._id)}
              >
                Release Email
              </button>
              <button
                className="btn-confirm"
                onClick={() => handleConfirm(selectedEmail._id)}
              >
                Confirm Threat
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast toast-${toast.type}`}>
          {toast.message}
        </div>
      )}
    </div>
  );
};

export default QuarantineBay;
