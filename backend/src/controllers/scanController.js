const axios = require('axios');
const simpleParser = require('mailparser').simpleParser;
const ScanHistory = require('../models/ScanHistory');
const Whitelist = require('../models/Whitelist');
const { extractDomainFromEmail, checkWhitelist } = require('../utils/domainUtils');
const { checkIpReputation } = require('../services/abuseipdb');
const { executePlaybook, shouldTriggerPlaybook } = require('../services/soar');

const scanEmail = async (req, res) => {
  let { text, sender_ip } = req.body;
  let subject = '';
  let senderEmail = '';
  let bodyText = '';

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
      bodyText = text;  // Store for quarantine
      senderEmail = parsed.from?.value?.[0]?.address || parsed.from?.text || '';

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

    // --- 2. WHITELIST PRE-CHECK (for tracking purposes) ---
    let isWhitelisted = false;
    let senderDomain = null;
    if (senderEmail) {
      senderDomain = extractDomainFromEmail(senderEmail);
      if (senderDomain) {
        isWhitelisted = await checkWhitelist(senderDomain, Whitelist);
      }
    }

    // --- 3. SEND TO PYTHON AI ---
    let aiResult;
    try {
      const aiServiceUrl = process.env.AI_SERVICE_URL || 'http://127.0.0.1:5001';
      const pythonResponse = await axios.post(
        `${aiServiceUrl}/predict`,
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

    // --- 4. ABUSEIPDB IP REPUTATION CHECK ---
    let ipReputation = null;
    if (sender_ip) {
      try {
        ipReputation = await checkIpReputation(sender_ip);
        // Merge IP reputation data into AI result
        if (ipReputation.ipStatus !== 'unknown') {
          aiResult.ip_status = ipReputation.ipStatus;
          aiResult.threat_type = ipReputation.threatType || aiResult.threat_type;
          aiResult.threat_level = ipReputation.threatLevel || aiResult.threat_level;
          aiResult.threat_source = ipReputation.threatSource || aiResult.threat_source;
        }
      } catch (ipErr) {
        console.error('IP reputation check failed:', ipErr.message);
        // Continue with scan even if IP check fails
      }
    }

    // --- 5. QUARANTINE INTERCEPT LOGIC ---
    const aiScore = aiResult.final_score || 0;
    const quarantineThreshold = parseInt(process.env.QUARANTINE_THRESHOLD) || 80;
    const verdict = aiResult.classification || aiResult.result || 'Safe';

    const userId = req.user ? req.user.id : null;

    // ENHANCED QUARANTINE LOGIC:
    // 1. Whitelisted sender flagged as phishing → ALWAYS quarantine (possible account compromise)
    // 2. High confidence phishing (>threshold) → Quarantine

    let shouldQuarantine = false;
    let quarantineReason = '';

    if (isWhitelisted && verdict === 'Phishing' && aiScore > 50) {
      // CRITICAL: Whitelisted sender is sending phishing - possible account compromise
      shouldQuarantine = true;
      quarantineReason = 'WHITELISTED_SENDER';
    } else if (aiScore > quarantineThreshold && verdict === 'Phishing') {
      // High confidence phishing
      shouldQuarantine = true;
      quarantineReason = 'HIGH_SCORE';
    }

    if (shouldQuarantine && userId) {
      try {
        const scanRecord = await ScanHistory.create({
          userId,
          senderEmail,
          subject,
          bodyText,
          senderIp:     sender_ip || '',
          verdict:      'Phishing',
          status:       'QUARANTINED',
          aiScore:      aiScore,
          finalScore:   aiResult.final_score   || 0,
          contentScore: aiResult.content_score || 0,
          networkScore: aiResult.network_score || 0,
          ipStatus:     aiResult.ip_status     || 'unknown',
          threatType:   aiResult.threat_type   || '',
          threatLevel:  aiResult.threat_level  || '',
          threatSource: aiResult.threat_source || '',
          forensicAlert: aiResult.forensic_alert || '',
          analysisText:  aiResult.analysis       || '',
          quarantineReason: quarantineReason,
          isWhitelistedSender: isWhitelisted,
        });

        // Trigger SOAR playbook if enabled (non-blocking)
        if (process.env.SOAR_ENABLED === 'true') {
          executePlaybook('high-risk-phishing', { scanRecord, user: req.user })
            .catch(err => console.error('SOAR playbook execution failed:', err.message));
        }
      } catch (saveErr) {
        console.error('Failed to save quarantined scan:', saveErr.message);
      }

      // Return different message based on quarantine reason
      const message = quarantineReason === 'WHITELISTED_SENDER'
        ? 'Email from whitelisted sender flagged as phishing - requires manual authentication'
        : 'Email flagged for manual Admin review';

      return res.status(200).json({
        message: 'Scan successful',
        result: 'Held for Review',
        reason: message,
        confidence: aiScore,
        quarantined: true,
        quarantineReason: quarantineReason,
        whitelisted: isWhitelisted,
        extracted_meta: { subject, sender_ip, senderEmail, senderDomain }
      });
    }

    // --- 6. WHITELISTED SENDER - PASS THROUGH (only if not flagged as phishing) ---
    if (isWhitelisted && verdict === 'Safe') {
      return res.status(200).json({
        message: 'Scan successful',
        result: 'Safe',
        reason: 'Whitelisted Domain',
        confidence: 100,
        whitelisted: true,
        extracted_meta: { subject, sender_ip, senderEmail, domain: senderDomain }
      });
    }

    // --- 7. NORMAL FLOW - SAVE TO HISTORY (best-effort, don't fail the request) ---
    if (userId) {
      ScanHistory.create({
        userId,
        senderEmail,
        subject,
        bodyText,
        senderIp:     sender_ip || '',
        verdict:      verdict,
        status:       verdict === 'Phishing' ? 'PHISHING' : 'SAFE',
        aiScore:      aiScore,
        finalScore:   aiResult.final_score   || 0,
        contentScore: aiResult.content_score || 0,
        networkScore: aiResult.network_score || 0,
        ipStatus:     aiResult.ip_status     || 'unknown',
        threatType:   aiResult.threat_type   || '',
        threatLevel:  aiResult.threat_level  || '',
        threatSource: aiResult.threat_source || '',
        forensicAlert: aiResult.forensic_alert || '',
        analysisText:  aiResult.analysis       || '',
        isWhitelistedSender: isWhitelisted,
      }).catch(() => {}); // silent — history failure must not break scan
    }

    // --- 8. RETURN RESULT ---
    return res.status(200).json({
      message:        'Scan successful',
      result:         verdict,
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
      extracted_meta: { subject, sender_ip, senderEmail },
      ip_reputation:  ipReputation?.details || null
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

// GET /api/admin/trend-data — returns 7-day aggregated scan data
const getTrendData = async (req, res) => {
  try {
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const aggregation = await ScanHistory.aggregate([
      { $match: { scannedAt: { $gte: sevenDaysAgo } } },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$scannedAt" } },
          phishing: { $sum: { $cond: [{ $eq: ["$verdict", "Phishing"] }, 1, 0] } },
          safe: { $sum: { $cond: [{ $eq: ["$verdict", "Safe"] }, 1, 0] } }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    // Fill missing dates with zero counts
    const trend = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];
      
      const existing = aggregation.find(item => item._id === dateStr);
      trend.push({
        date: dateStr,
        phishing: existing?.phishing || 0,
        safe: existing?.safe || 0
      });
    }

    return res.json({ trend });
  } catch (err) {
    console.error('Trend data fetch error:', err.message);
    return res.status(500).json({ message: 'Failed to fetch trend data.' });
  }
};

// GET /api/scan/check-ip — standalone IP reputation lookup
const checkIp = async (req, res) => {
  try {
    const { ip } = req.query;
    
    if (!ip) {
      return res.status(400).json({ message: 'IP address is required' });
    }

    const reputation = await checkIpReputation(ip);
    
    return res.json({
      ip,
      status: reputation.ipStatus,
      threatType: reputation.threatType,
      threatLevel: reputation.threatLevel,
      threatSource: reputation.threatSource,
      details: reputation.details
    });
  } catch (err) {
    console.error('IP check error:', err.message);
    return res.status(500).json({ message: 'Failed to check IP reputation.' });
  }
};

// GET /api/scan/report/:id — generates comprehensive scan report
const getScanReport = async (req, res) => {
  try {
    const { id } = req.params;
    const scanRecord = await ScanHistory.findById(id).populate('userId', 'username email').lean();

    if (!scanRecord) {
      return res.status(404).json({ message: 'Scan record not found' });
    }

    // Generate comprehensive report
    const report = {
      reportId: `RPT-${scanRecord._id.toString().slice(-8).toUpperCase()}`,
      generatedAt: new Date().toISOString(),
      scanTimestamp: scanRecord.scannedAt,

      // Summary
      summary: {
        verdict: scanRecord.verdict,
        status: scanRecord.status,
        riskLevel: scanRecord.aiScore >= 80 ? 'CRITICAL' :
                   scanRecord.aiScore >= 60 ? 'HIGH' :
                   scanRecord.aiScore >= 40 ? 'MEDIUM' : 'LOW',
        confidence: `${scanRecord.aiScore.toFixed(1)}%`
      },

      // Email Metadata
      emailMetadata: {
        subject: scanRecord.subject || 'No Subject',
        senderEmail: scanRecord.senderEmail || 'Unknown',
        senderIp: scanRecord.senderIp || 'Not Available',
        bodyPreview: scanRecord.bodyText ?
          scanRecord.bodyText.substring(0, 200) + (scanRecord.bodyText.length > 200 ? '...' : '') :
          'Not Available'
      },

      // Multi-Layer XDR Analysis
      xdrAnalysis: {
        contentLayer: {
          score: scanRecord.contentScore,
          assessment: scanRecord.contentScore > 50 ? 'SUSPICIOUS' : 'CLEAN',
          details: scanRecord.analysisText || 'Content analysis completed'
        },
        networkLayer: {
          score: scanRecord.networkScore,
          ipStatus: scanRecord.ipStatus,
          assessment: scanRecord.networkScore >= 90 ? 'BLOCKED' :
                      scanRecord.networkScore >= 40 ? 'CAUTION' : 'VERIFIED',
          threatType: scanRecord.threatType || 'None Detected',
          threatLevel: scanRecord.threatLevel || 'None',
          threatSource: scanRecord.threatSource || 'N/A'
        },
        correlatedScore: {
          finalScore: scanRecord.finalScore,
          formula: 'Max(ContentScore, NetworkScore) with threat overrides',
          explanation: scanRecord.networkScore >= 90 ?
            'Network threat detected - score elevated to maximum' :
            scanRecord.contentScore > 50 ?
            'Content analysis indicates phishing patterns' :
            'No significant threats detected'
        }
      },

      // Forensic Indicators
      forensicIndicators: {
        alert: scanRecord.forensicAlert || null,
        indicators: []
      },

      // Recommendations
      recommendations: generateRecommendations(scanRecord),

      // Scanned By
      scannedBy: scanRecord.userId ? {
        username: scanRecord.userId.username,
        email: scanRecord.userId.email
      } : { username: 'Guest', email: 'N/A' }
    };

    // Add forensic indicators based on analysis
    if (scanRecord.ipStatus === 'blocked') {
      report.forensicIndicators.indicators.push({
        type: 'NETWORK_THREAT',
        severity: 'HIGH',
        description: `Sender IP ${scanRecord.senderIp} is on threat blocklist`
      });
    }
    if (scanRecord.contentScore > 70) {
      report.forensicIndicators.indicators.push({
        type: 'PHISHING_CONTENT',
        severity: 'HIGH',
        description: 'Email content contains high-confidence phishing patterns'
      });
    }
    if (scanRecord.contentScore > 50 && scanRecord.contentScore <= 70) {
      report.forensicIndicators.indicators.push({
        type: 'SUSPICIOUS_CONTENT',
        severity: 'MEDIUM',
        description: 'Email content contains suspicious patterns'
      });
    }

    return res.json({ report });
  } catch (err) {
    console.error('Report generation error:', err.message);
    return res.status(500).json({ message: 'Failed to generate report.' });
  }
};

// Helper function to generate recommendations
function generateRecommendations(scanRecord) {
  const recommendations = [];

  if (scanRecord.verdict === 'Phishing') {
    recommendations.push({
      priority: 'HIGH',
      action: 'Do not click any links or download attachments from this email'
    });
    recommendations.push({
      priority: 'HIGH',
      action: 'Report this email to your IT security team'
    });
    if (scanRecord.ipStatus === 'blocked') {
      recommendations.push({
        priority: 'CRITICAL',
        action: `Block sender IP ${scanRecord.senderIp} at firewall level`
      });
    }
    if (scanRecord.senderEmail) {
      recommendations.push({
        priority: 'MEDIUM',
        action: `Add ${scanRecord.senderEmail} to email blocklist`
      });
    }
  } else {
    recommendations.push({
      priority: 'LOW',
      action: 'Email appears safe, but always verify sender identity for sensitive requests'
    });
  }

  if (scanRecord.status === 'QUARANTINED') {
    recommendations.push({
      priority: 'HIGH',
      action: 'Email is quarantined pending admin review'
    });
  }

  return recommendations;
}

// GET /api/scan/stats — returns user scan statistics
const getUserScanStats = async (req, res) => {
  try {
    const userId = req.user.id;

    const [total, phishing, safe, quarantined] = await Promise.all([
      ScanHistory.countDocuments({ userId }),
      ScanHistory.countDocuments({ userId, verdict: 'Phishing' }),
      ScanHistory.countDocuments({ userId, verdict: 'Safe' }),
      ScanHistory.countDocuments({ userId, status: 'QUARANTINED' })
    ]);

    // Get recent threats
    const recentThreats = await ScanHistory.find({
      userId,
      verdict: 'Phishing'
    })
      .sort({ scannedAt: -1 })
      .limit(5)
      .select('subject senderEmail aiScore scannedAt threatType')
      .lean();

    return res.json({
      stats: {
        totalScans: total,
        phishingDetected: phishing,
        safeEmails: safe,
        quarantined: quarantined,
        threatRate: total > 0 ? ((phishing / total) * 100).toFixed(1) : 0
      },
      recentThreats
    });
  } catch (err) {
    console.error('Stats fetch error:', err.message);
    return res.status(500).json({ message: 'Failed to fetch stats.' });
  }
};

module.exports = { scanEmail, getScanHistory, getTrendData, checkIp, getScanReport, getUserScanStats };