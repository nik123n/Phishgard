import { useState, useEffect } from 'react';
import { FiUser, FiMail, FiLock, FiSave, FiCheckCircle, FiAlertCircle, FiShield } from 'react-icons/fi';
import { getProfile, updateProfile } from '../services/api';
import Navbar from '../components/Navbar';
import '../App.css';
import './Profile.css';

const Profile = () => {
  const [form,    setForm]    = useState({ username: '', email: '', password: '', confirm: '' });
  const [status,  setStatus]  = useState(null);   // null | 'success' | 'error'
  const [message, setMessage] = useState('');
  const [saving,  setSaving]  = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getProfile()
      .then(u => setForm(f => ({ ...f, username: u.username, email: u.email })))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setStatus(null);

    if (form.password && form.password !== form.confirm) {
      setStatus('error');
      setMessage('Passwords do not match.');
      return;
    }

    setSaving(true);
    try {
      const payload = { username: form.username, email: form.email };
      if (form.password) payload.password = form.password;

      await updateProfile(payload);
      setStatus('success');
      setMessage('Profile updated successfully!');
      setForm(f => ({ ...f, password: '', confirm: '' }));
    } catch (err) {
      setStatus('error');
      setMessage(err.response?.data?.message || 'Update failed. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleChange = (e) => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  return (
    <div className="pg-page">
      <Navbar
        links={[
          { label: 'Dashboard', path: '/user-portal' },
          { label: 'History',   path: '/history' },
          { label: 'Profile',   path: '/profile', icon: <FiUser size={13}/> },
        ]}
        role="End User"
      />

      <div className="profile-body">
        <div className="profile-header">
          <h1 className="profile-title">My Profile</h1>
          <p className="profile-subtitle">Manage your account information and security settings.</p>
        </div>

        <div className="profile-layout">
          {/* Avatar card */}
          <div className="profile-avatar-card">
            <div className="avatar-ring">
              <div className="avatar-initials">
                {form.username ? form.username.charAt(0).toUpperCase() : '?'}
              </div>
            </div>
            <div className="avatar-name">{form.username || '—'}</div>
            <div className="avatar-email">{form.email || '—'}</div>
            <div className="avatar-role-pill">
              <FiShield size={11}/> End User
            </div>
          </div>

          {/* Edit card */}
          <div className="profile-edit-card">
            {loading ? (
              <div style={{ padding: '40px', textAlign: 'center', color: '#7c6aaa' }}>Loading…</div>
            ) : (
              <form onSubmit={handleSave} className="profile-form">
                <h3 className="profile-form-title">Account Details</h3>

                <div className="prof-field">
                  <label className="prof-label"><FiUser size={13}/> Username</label>
                  <input className="prof-input" type="text" name="username" value={form.username} onChange={handleChange} placeholder="Your username" required />
                </div>

                <div className="prof-field">
                  <label className="prof-label"><FiMail size={13}/> Email</label>
                  <input className="prof-input" type="email" name="email" value={form.email} onChange={handleChange} placeholder="Your email" required />
                </div>

                <div className="prof-divider"/>

                <h3 className="profile-form-title">Change Password <span style={{ color: '#4d5680', fontSize: '0.78rem', fontWeight: 400 }}>(leave blank to keep current)</span></h3>

                <div className="prof-field">
                  <label className="prof-label"><FiLock size={13}/> New Password</label>
                  <input className="prof-input" type="password" name="password" value={form.password} onChange={handleChange} placeholder="••••••••" />
                </div>

                <div className="prof-field">
                  <label className="prof-label"><FiLock size={13}/> Confirm Password</label>
                  <input
                    className={`prof-input ${form.password && form.confirm && form.password !== form.confirm ? 'input-error' : ''}`}
                    type="password" name="confirm" value={form.confirm} onChange={handleChange} placeholder="••••••••"
                  />
                  {form.password && form.confirm && form.password !== form.confirm && (
                    <span className="field-error">Passwords don't match</span>
                  )}
                </div>

                {status === 'success' && (
                  <div className="prof-alert prof-alert-success">
                    <FiCheckCircle size={14}/> {message}
                  </div>
                )}
                {status === 'error' && (
                  <div className="prof-alert prof-alert-error">
                    <FiAlertCircle size={14}/> {message}
                  </div>
                )}

                <button type="submit" className="prof-save-btn" disabled={saving}>
                  {saving ? 'Saving…' : <><FiSave size={14}/> Save Changes</>}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;
