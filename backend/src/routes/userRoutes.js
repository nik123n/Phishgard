const express   = require('express');
const router    = express.Router();
const bcrypt    = require('bcryptjs');
const { protect } = require('../middleware/authMiddleware');
const User      = require('../models/User');

// GET /api/user/profile
router.get('/profile', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password_hash').lean();
    if (!user) return res.status(404).json({ message: 'User not found.' });
    return res.json(user);
  } catch (err) {
    console.error('Profile fetch error:', err.message);
    return res.status(500).json({ message: 'Failed to fetch profile.' });
  }
});

// PUT /api/user/profile
router.put('/profile', protect, async (req, res) => {
  try {
    const { username, email, password } = req.body;
    const update = {};
    if (username) update.username = username;
    if (email)    update.email    = email;
    if (password) update.password_hash = await bcrypt.hash(password, 10);

    const user = await User.findByIdAndUpdate(
      req.user.id,
      { $set: update },
      { new: true, runValidators: true }
    ).select('-password_hash').lean();

    return res.json({ message: 'Profile updated.', user });
  } catch (err) {
    console.error('Profile update error:', err.message);
    return res.status(500).json({ message: 'Failed to update profile.' });
  }
});

module.exports = router;
