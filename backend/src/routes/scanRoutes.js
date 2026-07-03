const express = require('express');
const router  = express.Router();
const multer  = require('multer');
const path    = require('path');
const fs      = require('fs');
const { protect } = require('../middleware/authMiddleware');
const { scanEmail, getScanHistory, checkIp, getScanReport, getUserScanStats } = require('../controllers/scanController');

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
router.get('/check-ip', protect, checkIp);

// ── Scan Report Generation (protected) ────────────────────────────────────────
// GET /api/scan/report/:id - Generate comprehensive scan report
router.get('/report/:id', protect, getScanReport);

// ── User Scan Statistics (protected) ──────────────────────────────────────────
// GET /api/scan/stats - Get user's scan statistics
router.get('/stats', protect, getUserScanStats);

module.exports = router;