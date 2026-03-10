const axios = require('axios');
const simpleParser = require('mailparser').simpleParser;
const ScanHistory = require('../models/ScanHistory');

const scanEmail = async (req, res) => {
  let { text, sender_ip } = req.body;
  let subject = '';

  try {
    // --- 1. HANDLE FILE UPLOAD (.eml) ---
    if (req.file) {
      let parsed;
      try {
        parsed = await simpleParser(req.file.buffer);
      } catch (parseErr) {
        return res.status(400).json({ message: 'Failed to parse .eml file. Ensure it is a valid RFC822 email.' });
      }

      subject  = parsed.subject || 'No Subject';
      text     = parsed.text || parsed.html || '';

      // Auto-extract IP from Received headers if not manually provided
      if (!sender_ip) {
        const receivedHeader = parsed.headers.get('received');
        if (receivedHeader) {
          const ipMatch = JSON.stringify(receivedHeader).match(/(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})/);
          if (ipMatch) sender_ip = ipMatch[0];
        }
      }
    }

    if (!text || !text.trim()) {
      return res.status(400).json({ message: 'No email text found in request.' });
    }

    // --- 2. SEND TO PYTHON AI ---
    let aiResult;
    try {
      const pythonResponse = await axios.post(
        'http://127.0.0.1:5001/predict',
        { text, sender_ip },
        { timeout: 15000 }
      );
      aiResult = pythonResponse.data;
    } catch (axiosErr) {
      const isOffline =
        axiosErr.code === 'ECONNREFUSED' ||
        axiosErr.code === 'ECONNRESET'   ||
        axiosErr.code === 'ETIMEDOUT';

      if (isOffline) {
        return res.status(503).json({
          message: 'AI service is currently offline. Please start the Python server and try again.',
          pythonOffline: true,
        });
      }
      throw axiosErr; // unexpected error — let outer catch handle it
    }

    // --- 3. SAVE TO HISTORY (best-effort, don't fail the request) ---
    const userId = req.user ? req.user.id : null;
    if (userId) {
      ScanHistory.create({
        userId,
        subject,
        senderIp:     sender_ip || '',
        verdict:      aiResult.classification || aiResult.result || 'Safe',
        finalScore:   aiResult.final_score   || 0,
        contentScore: aiResult.content_score || 0,
        networkScore: aiResult.network_score || 0,
        ipStatus:     aiResult.ip_status     || 'unknown',
        threatType:   aiResult.threat_type   || '',
        threatLevel:  aiResult.threat_level  || '',
        threatSource: aiResult.threat_source || '',
        forensicAlert: aiResult.forensic_alert || '',
        analysisText:  aiResult.analysis       || '',
      }).catch(() => {}); // silent — history failure must not break scan
    }

    // --- 4. RETURN RESULT ---
    return res.status(200).json({
      message:        'Scan successful',
      result:         aiResult.classification || aiResult.result,
      final_score:    aiResult.final_score,
      content_score:  aiResult.content_score,
      network_score:  aiResult.network_score,
      confidence:     aiResult.final_score,
      ip_status:      aiResult.ip_status     || 'unknown',
      threat_type:    aiResult.threat_type   || '',
      threat_level:   aiResult.threat_level  || '',
      threat_source:  aiResult.threat_source || '',
      analysis:       aiResult.analysis,
      forensic_alert: aiResult.forensic_alert,
      extracted_meta: { subject, sender_ip },
    });

  } catch (error) {
    console.error('Scan error:', error.message);
    return res.status(500).json({
      message: 'Scan processing failed.',
      error: error.message,
    });
  }
};

// GET /api/scan/history — returns paginated history for logged-in user
const getScanHistory = async (req, res) => {
  try {
    const page  = parseInt(req.query.page)  || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip  = (page - 1) * limit;

    const [records, total] = await Promise.all([
      ScanHistory.find({ userId: req.user.id })
        .sort({ scannedAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      ScanHistory.countDocuments({ userId: req.user.id }),
    ]);

    return res.json({ records, total, page, pages: Math.ceil(total / limit) });
  } catch (err) {
    console.error('History fetch error:', err.message);
    return res.status(500).json({ message: 'Failed to fetch history.' });
  }
};

module.exports = { scanEmail, getScanHistory };