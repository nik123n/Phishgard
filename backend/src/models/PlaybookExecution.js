const mongoose = require('mongoose');

const playbookExecutionSchema = new mongoose.Schema({
  playbookName: {
    type: String,
    required: true
  },
  triggeredBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'ScanHistory',
    required: true
  },
  executedAt: {
    type: Date,
    default: Date.now
  },
  actions: [{
    type: {
      type: String,
      required: true
    },
    status: {
      type: String,
      enum: ['success', 'failed'],
      required: true
    },
    result: mongoose.Schema.Types.Mixed,
    error: String,
    executedAt: {
      type: Date,
      default: Date.now
    }
  }],
  overallStatus: {
    type: String,
    enum: ['completed', 'partial', 'failed'],
    required: true
  },
  duration: {
    type: Number  // milliseconds
  }
});

// Index for history queries
playbookExecutionSchema.index({ executedAt: -1 });

module.exports = mongoose.model('PlaybookExecution', playbookExecutionSchema);
