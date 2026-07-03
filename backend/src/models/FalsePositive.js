const mongoose = require('mongoose');

const falsePositiveSchema = new mongoose.Schema({
  originalScanId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'ScanHistory',
    required: true,
    index: true
  },
  text: {
    type: String,
    required: true
  },
  senderEmail: {
    type: String,
    default: ''
  },
  subject: {
    type: String,
    default: ''
  },
  aiScore: {
    type: Number,
    required: true
  },
  releasedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  dateReleased: {
    type: Date,
    default: Date.now
  },
  notes: {
    type: String,
    default: ''
  }
});

// Index for analytics queries
falsePositiveSchema.index({ dateReleased: -1 });

module.exports = mongoose.model('FalsePositive', falsePositiveSchema);
