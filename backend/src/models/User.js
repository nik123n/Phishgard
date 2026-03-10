
const mongoose = require('mongoose');

const userSchema = mongoose.Schema({
  username: {
    type: String,
    required: true,
    unique: true
  },
  email: {
    type: String,
    required: true,
    unique: true
  },
  password_hash: {
    type: String,
    required: true
  },
  role: {
    type: String,
    enum: ['End User', 'Security Analyst'],
    default: 'End User'
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('User', userSchema);