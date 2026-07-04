import React, { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import './WhitelistManager.css';

const WhitelistManager = () => {
  const [whitelists, setWhitelists] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newDomain, setNewDomain] = useState('');
  const [newReason, setNewReason] = useState('');
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, type) => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  }, []);

  const fetchWhitelists = useCallback(async () => {
    try {
      setLoading(true);
      const user = JSON.parse(localStorage.getItem('user'));
      const response = await axios.get('http://localhost:5000/api/admin/whitelist', {
        headers: { Authorization: `Bearer ${user.token}` }
      });
      setWhitelists(response.data.whitelists || []);
    } catch (error) {
      console.error('Failed to fetch whitelists:', error);
      showToast('Failed to load whitelist', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchWhitelists();
  }, [fetchWhitelists]);

  const handleAddWhitelist = async () => {
    if (!newDomain.trim()) {
      showToast('Please enter a domain', 'error');
      return;
    }

    try {
      const user = JSON.parse(localStorage.getItem('user'));
      await axios.post(
        'http://localhost:5000/api/admin/whitelist',
        { domain: newDomain.trim().toLowerCase(), reason: newReason },
        { headers: { Authorization: `Bearer ${user.token}` } }
      );
      showToast('Domain added to whitelist', 'success');
      setShowAddModal(false);
      setNewDomain('');
      setNewReason('');
      fetchWhitelists();
    } catch (error) {
      console.error('Failed to add whitelist:', error);
      showToast(error.response?.data?.message || 'Failed to add domain', 'error');
    }
  };

  const handleRemoveWhitelist = async (id) => {
    if (!confirm('Are you sure you want to remove this domain from the whitelist?')) {
      return;
    }

    try {
      const user = JSON.parse(localStorage.getItem('user'));
      await axios.delete(`http://localhost:5000/api/admin/whitelist/${id}`, {
        headers: { Authorization: `Bearer ${user.token}` }
      });
      showToast('Domain removed from whitelist', 'success');
      fetchWhitelists();
    } catch (error) {
      console.error('Failed to remove whitelist:', error);
      showToast('Failed to remove domain', 'error');
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString();
  };

  if (loading) {
    return <div className="whitelist-loading">Loading whitelist...</div>;
  }

  return (
    <div className="whitelist-manager">
      <div className="whitelist-header">
        <div>
          <h2>Whitelist Management</h2>
          <p className="whitelist-subtitle">
            Manage trusted domains that bypass AI phishing detection ({whitelists.length} domains)
          </p>
        </div>
        <button className="btn-add-whitelist" onClick={() => setShowAddModal(true)}>
          + Add Domain
        </button>
      </div>

      {whitelists.length === 0 ? (
        <div className="whitelist-empty">
          <p>No whitelisted domains. Add trusted domains to bypass phishing detection.</p>
        </div>
      ) : (
        <div className="whitelist-table-container">
          <table className="whitelist-table">
            <thead>
              <tr>
                <th>Domain</th>
                <th>Reason</th>
                <th>Added By</th>
                <th>Added On</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {whitelists.map((item) => (
                <tr key={item._id}>
                  <td>
                    <span className="domain-badge">{item.domain}</span>
                  </td>
                  <td>{item.reason || '—'}</td>
                  <td>{item.addedBy?.username || 'System'}</td>
                  <td>{formatDate(item.addedAt)}</td>
                  <td>
                    <button
                      className="btn-remove"
                      onClick={() => handleRemoveWhitelist(item._id)}
                    >
                      Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Add Whitelist Modal */}
      {showAddModal && (
        <div className="modal-overlay" onClick={() => setShowAddModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Add Domain to Whitelist</h3>
              <button className="modal-close" onClick={() => setShowAddModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Domain Name</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="example.com"
                  value={newDomain}
                  onChange={(e) => setNewDomain(e.target.value)}
                />
                <small>Enter the domain without protocol (e.g., company.com)</small>
              </div>
              <div className="form-group">
                <label>Reason (Optional)</label>
                <textarea
                  className="form-textarea"
                  placeholder="Why is this domain trusted?"
                  value={newReason}
                  onChange={(e) => setNewReason(e.target.value)}
                  rows={3}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn-cancel" onClick={() => setShowAddModal(false)}>
                Cancel
              </button>
              <button className="btn-add" onClick={handleAddWhitelist}>
                Add to Whitelist
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div className={`toast toast-${toast.type}`}>
          {toast.message}
        </div>
      )}
    </div>
  );
};

export default WhitelistManager;
