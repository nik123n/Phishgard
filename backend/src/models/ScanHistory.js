const mongoose = require('mongoose');

const scanHistorySchema = new mongoose.Schema({
  userId:        { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  subject:       { type: String, default: 'No Subject' },
  senderIp:      { type: String, default: '' },
  verdict:       { type: String, enum: ['Phishing', 'Safe'], required: true },
  finalScore:    { type: Number, required: true },
  contentScore:  { type: Number, default: 0 },
  networkScore:  { type: Number, default: 0 },
  ipStatus:      { type: String, default: 'unknown' },   // 'blocked' | 'safe' | 'unknown'
  threatType:    { type: String, default: '' },
  threatLevel:   { type: String, default: '' },
  threatSource:  { type: String, default: '' },
  forensicAlert: { type: String, default: '' },
  analysisText:  { type: String, default: '' },
  scannedAt:     { type: Date, default: Date.now },
});

// Index for fast per-user history queries
scanHistorySchema.index({ userId: 1, scannedAt: -1 });

module.exports = mongoose.model('ScanHistory', scanHistorySchema);
