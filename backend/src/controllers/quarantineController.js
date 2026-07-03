const ScanHistory = require('../models/ScanHistory');
const FalsePositive = require('../models/FalsePositive');

/**
 * GET /api/admin/quarantine
 * Fetch all quarantined emails with pagination
 */
const getQuarantineQueue = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const [records, total] = await Promise.all([
      ScanHistory.find({ status: 'QUARANTINED' })
        .sort({ scannedAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      ScanHistory.countDocuments({ status: 'QUARANTINED' })
    ]);

    return res.json({
      records,
      total,
      page,
      pages: Math.ceil(total / limit)
    });
  } catch (err) {
    console.error('Quarantine queue fetch error:', err.message);
    return res.status(500).json({ 
      message: 'Database operation failed. Please try again.' 
    });
  }
};

/**
 * POST /api/admin/quarantine/:id/release
 * Release quarantined email and optionally whitelist sender
 */
const releaseEmail = async (req, res) => {
  try {
    const { id } = req.params;
    const { addToWhitelist } = req.body; // Optional: add sender to whitelist

    // Find the quarantined email
    const scanRecord = await ScanHistory.findById(id);

    if (!scanRecord) {
      return res.status(404).json({
        message: 'Quarantined email not found'
      });
    }

    if (scanRecord.status !== 'QUARANTINED') {
      return res.status(400).json({
        message: 'Email is not in quarantine status'
      });
    }

    // Update status to SAFE
    scanRecord.status = 'SAFE';
    scanRecord.verdict = 'Safe';
    await scanRecord.save();

    // Log as false positive
    await FalsePositive.create({
      originalScanId: scanRecord._id,
      text: scanRecord.bodyText || scanRecord.analysisText,
      senderEmail: scanRecord.senderEmail,
      subject: scanRecord.subject,
      aiScore: scanRecord.aiScore,
      releasedBy: req.user.id,
      dateReleased: new Date()
    });

    // Optionally add sender to whitelist
    if (addToWhitelist && scanRecord.senderEmail) {
      const Whitelist = require('../models/Whitelist');
      const { extractDomainFromEmail } = require('../utils/domainUtils');

      const domain = extractDomainFromEmail(scanRecord.senderEmail);
      if (domain) {
        try {
          await Whitelist.findOneAndUpdate(
            { domain },
            {
              domain,
              addedBy: req.user.id,
              addedAt: new Date(),
              reason: `False positive release from quarantine - ${scanRecord.subject}`
            },
            { upsert: true, new: true }
          );
        } catch (whitelistErr) {
          console.error('Failed to whitelist domain:', whitelistErr.message);
          // Continue even if whitelist fails
        }
      }
    }

    return res.json({
      success: true,
      message: addToWhitelist
        ? 'Email released, marked as safe, and sender whitelisted'
        : 'Email released and marked as safe'
    });
  } catch (err) {
    console.error('Release email error:', err.message);
    return res.status(500).json({
      message: 'Database operation failed. Please try again.'
    });
  }
};

/**
 * POST /api/admin/quarantine/:id/confirm
 * Confirm quarantined email as phishing threat
 */
const confirmThreat = async (req, res) => {
  try {
    const { id } = req.params;

    // Find the quarantined email
    const scanRecord = await ScanHistory.findById(id);

    if (!scanRecord) {
      return res.status(404).json({ 
        message: 'Quarantined email not found' 
      });
    }

    if (scanRecord.status !== 'QUARANTINED') {
      return res.status(400).json({ 
        message: 'Email is not in quarantine status' 
      });
    }

    // Update status to PHISHING (permanent)
    scanRecord.status = 'PHISHING';
    scanRecord.verdict = 'Phishing';
    await scanRecord.save();

    return res.json({
      success: true,
      message: 'Threat confirmed and marked as phishing'
    });
  } catch (err) {
    console.error('Confirm threat error:', err.message);
    return res.status(500).json({ 
      message: 'Database operation failed. Please try again.' 
    });
  }
};

module.exports = {
  getQuarantineQueue,
  releaseEmail,
  confirmThreat
};
