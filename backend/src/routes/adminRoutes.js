const express = require('express');
const router  = express.Router();
const { protect } = require('../middleware/authMiddleware');
const ScanHistory = require('../models/ScanHistory');

// GET /api/admin/stats — real DB counts
router.get('/stats', protect, async (req, res) => {
  try {
    const [total, phishing, safe] = await Promise.all([
      ScanHistory.countDocuments(),
      ScanHistory.countDocuments({ verdict: 'Phishing' }),
      ScanHistory.countDocuments({ verdict: 'Safe' }),
    ]);
    return res.json({ total, phishing, safe });
  } catch (err) {
    console.error('Admin stats error:', err.message);
    return res.status(500).json({ message: 'Failed to fetch stats.' });
  }
});

// GET /api/admin/recent-alerts — last 5 high-risk scans
router.get('/recent-alerts', protect, async (req, res) => {
  try {
    const alerts = await ScanHistory.find({ verdict: 'Phishing' })
      .sort({ scannedAt: -1 })
      .limit(5)
      .populate('userId', 'username email')
      .lean();
    return res.json({ alerts });
  } catch (err) {
    console.error('Admin alerts error:', err.message);
    return res.status(500).json({ message: 'Failed to fetch alerts.' });
  }
});
// GET /api/admin/users — all registered users
router.get('/users', protect, async (req, res) => {
  try {
    const User = require('../models/User');
    const users = await User.find()
      .select('-password_hash')
      .sort({ createdAt: -1 })
      .lean();
    return res.json({ users });
  } catch (err) {
    console.error('Admin users error:', err.message);
    return res.status(500).json({ message: 'Failed to fetch users.' });
  }
});

module.exports = router;
