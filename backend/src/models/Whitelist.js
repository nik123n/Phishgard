const mongoose = require('mongoose');

const whitelistSchema = new mongoose.Schema({
  domain: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
    index: true  // Fast lookup during scans
  },
  addedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  addedAt: {
    type: Date,
    default: Date.now
  },
  reason: {
    type: String,
    default: ''
  }
});

module.exports = mongoose.model('Whitelist', whitelistSchema);
