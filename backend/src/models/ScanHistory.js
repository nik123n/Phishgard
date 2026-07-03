const mongoose = require('mongoose');

const scanHistorySchema = new mongoose.Schema({
  userId:        { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  senderEmail:   { type: String, default: '' },  // For quarantine system
  subject:       { type: String, default: 'No Subject' },
  bodyText:      { type: String, default: '' },  // For quarantine review
  senderIp:      { type: String, default: '' },
  verdict:       { type: String, enum: ['Phishing', 'Safe'], required: true },
  status:        { type: String, enum: ['SAFE', 'PHISHING', 'QUARANTINED'], default: 'SAFE' },
  aiScore:       { type: Number, default: 0 },  // AI confidence score
  finalScore:    { type: Number, required: true },
  contentScore:  { type: Number, default: 0 },
  networkScore:  { type: Number, default: 0 },
  ipStatus:      { type: String, default: 'unknown' },   // 'blocked' | 'safe' | 'unknown'
  threatType:    { type: String, default: '' },
  threatLevel:   { type: String, default: '' },
  threatSource:  { type: String, default: '' },
  forensicAlert: { type: String, default: '' },
  analysisText:  { type: String, default: '' },
  quarantineReason: { type: String, enum: ['HIGH_SCORE', 'WHITELISTED_SENDER', 'MANUAL'], default: '' },  // Reason for quarantine
  isWhitelistedSender: { type: Boolean, default: false },  // Flag for whitelisted sender emails
  scannedAt:     { type: Date, default: Date.now },
});

// Index for fast per-user history queries
scanHistorySchema.index({ userId: 1, scannedAt: -1 });
// NEW: Index for quarantine queries
scanHistorySchema.index({ status: 1, scannedAt: -1 });

module.exports = mongoose.model('ScanHistory', scanHistorySchema);
