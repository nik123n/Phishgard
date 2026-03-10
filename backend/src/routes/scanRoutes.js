const express = require('express');
const router  = express.Router();
const multer  = require('multer');
const path    = require('path');
const fs      = require('fs');
const { protect } = require('../middleware/authMiddleware');
const { scanEmail, getScanHistory } = require('../controllers/scanController');

// Multer — memory storage, 5 MB limit, eml-only filter
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype === 'message/rfc822' || file.originalname.endsWith('.eml')) {
      cb(null, true);
    } else {
      cb(new Error('Only .eml files are accepted.'));
    }
  },
});

// Multer error handler middleware
const handleMulterError = (err, _req, res, next) => {
  if (err) return res.status(400).json({ message: err.message });
  next();
};

// Health-check (public)
router.get('/status', (_req, res) => res.json({ status: 'ok' }));

// Analyze (protected)
router.post('/analyze', protect, upload.single('file'), handleMulterError, scanEmail);

// History (protected)
router.get('/history', protect, getScanHistory);

// ── IP Intelligence lookup (protected) ────────────────────────────────────────
// GET /api/scan/check-ip?ip=1.2.3.4
router.get('/check-ip', protect, (req, res) => {
  const { ip } = req.query;

  if (!ip || !ip.trim()) {
    return res.status(400).json({ message: 'Please provide an IP address to check.' });
  }

  try {
    const dbPath = path.join(__dirname, '../../ai/mock_network_logs.json');
    const db     = JSON.parse(fs.readFileSync(dbPath, 'utf8'));

    const entry = db.find(e => e.ip === ip.trim());

    if (!entry) {
      return res.json({
        ip: ip.trim(),
        found: false,
        status: 'unknown',
        threat_type: null,
        threat_level: null,
        source: null,
        description: 'This IP was not found in the threat intelligence database.',
        last_seen: null,
        network_score: 0,
      });
    }

    // Score mapping by threat level
    const scoreMap = { critical: 95, high: 90, medium: 70, low: 40 };
    const network_score = entry.status === 'blocked'
      ? (scoreMap[(entry.threat_level || '').toLowerCase()] ?? 80)
      : 0;

    return res.json({
      ip: entry.ip,
      found: true,
      status: entry.status,
      threat_type:  entry.threat_type  || null,
      threat_level: entry.threat_level || null,
      source:       entry.source       || null,
      description:  entry.description  || null,
      last_seen:    entry.last_seen    || null,
      network_score,
    });

  } catch (err) {
    console.error('check-ip error:', err.message);
    res.status(500).json({ message: 'Failed to read threat database.' });
  }
});

module.exports = router;