import axios from 'axios';

const BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

// ── Auth helpers ─────────────────────────────────────────────────────────────
const getUser = () => JSON.parse(localStorage.getItem('user') || 'null');

export const getAuthHeader = () => {
  const user = getUser();
  return user?.token ? { Authorization: `Bearer ${user.token}` } : {};
};

// ── Auth ─────────────────────────────────────────────────────────────────────
export const register = async (userData) => {
  const { data } = await axios.post(`${BASE}/auth/register`, userData);
  return data;
};

export const login = async (userData) => {
  const { data } = await axios.post(`${BASE}/auth/login`, userData);
  if (data.token) localStorage.setItem('user', JSON.stringify(data));
  return data;
};

export const guestLogin = async () => {
  const { data } = await axios.post(`${BASE}/auth/guest-login`, {});
  if (data.token) localStorage.setItem('user', JSON.stringify(data));
  return data;
};

export const logout = () => localStorage.removeItem('user');

// ── Scan ──────────────────────────────────────────────────────────────────────
export const scanText = async (text, senderIp) => {
  const { data } = await axios.post(
    `${BASE}/scan/analyze`,
    { text, sender_ip: senderIp },
    { headers: getAuthHeader() }
  );
  return data;
};

export const scanFile = async (file, senderIp) => {
  const fd = new FormData();
  fd.append('file', file);
  if (senderIp) fd.append('sender_ip', senderIp);
  const { data } = await axios.post(`${BASE}/scan/analyze`, fd, {
    headers: { ...getAuthHeader(), 'Content-Type': 'multipart/form-data' },
  });
  return data;
};

export const getScanHistory = async (page = 1) => {
  const { data } = await axios.get(`${BASE}/scan/history?page=${page}`, {
    headers: getAuthHeader(),
  });
  return data;
};

export const checkIp = async (ip) => {
  const { data } = await axios.get(`${BASE}/scan/check-ip`, {
    params: { ip },
    headers: getAuthHeader(),
  });
  return data;
};

// ── Admin ─────────────────────────────────────────────────────────────────────
export const getAdminStats = async () => {
  const { data } = await axios.get(`${BASE}/admin/stats`, { headers: getAuthHeader() });
  return data;
};

export const getGlobalStats = async () => {
  const { data } = await axios.get(`${BASE}/admin/global-stats`);
  return data;
};

export const getRecentAlerts = async () => {
  const { data } = await axios.get(`${BASE}/admin/recent-alerts`, { headers: getAuthHeader() });
  return data;
};

export const getAllUsers = async () => {
  const { data } = await axios.get(`${BASE}/admin/users`, { headers: getAuthHeader() });
  return data;
};

// ── User profile ──────────────────────────────────────────────────────────────
export const getProfile = async () => {
  const { data } = await axios.get(`${BASE}/user/profile`, { headers: getAuthHeader() });
  return data;
};

export const updateProfile = async (payload) => {
  const { data } = await axios.put(`${BASE}/user/profile`, payload, { headers: getAuthHeader() });
  return data;
};

// ── Trend Data ────────────────────────────────────────────────────────────────
export const getTrendData = async () => {
  const { data } = await axios.get(`${BASE}/admin/trend-data`, { headers: getAuthHeader() });
  return data;
};

// ── Quarantine Management ─────────────────────────────────────────────────────
export const getQuarantineQueue = async (page = 1) => {
  const { data } = await axios.get(`${BASE}/admin/quarantine?page=${page}`, {
    headers: getAuthHeader(),
  });
  return data;
};

export const releaseQuarantinedEmail = async (id) => {
  const { data } = await axios.post(`${BASE}/admin/quarantine/${id}/release`, {}, {
    headers: getAuthHeader(),
  });
  return data;
};

export const confirmQuarantinedThreat = async (id) => {
  const { data} = await axios.post(`${BASE}/admin/quarantine/${id}/confirm`, {}, {
    headers: getAuthHeader(),
  });
  return data;
};

// ── SOAR Playbooks ────────────────────────────────────────────────────────────
export const getPlaybookHistory = async (page = 1) => {
  const { data } = await axios.get(`${BASE}/admin/playbook-history?page=${page}`, {
    headers: getAuthHeader(),
  });
  return data;
};
