const User = require('../models/User');
const bcrypt = require('bcryptjs');

/**
 * GET /api/user/profile
 * Get current user profile
 */
const getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password_hash');
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    return res.json({
      username: user.username,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt
    });
  } catch (err) {
    console.error('Profile fetch error:', err.message);
    return res.status(500).json({ message: 'Failed to fetch profile' });
  }
};

/**
 * PUT /api/user/profile
 * Update user profile
 */
const updateProfile = async (req, res) => {
  try {
    const { username, email, password, passwordConfirm } = req.body;
    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Validate username
    if (username && username.trim().length < 3) {
      return res.status(400).json({ message: 'Username must be at least 3 characters' });
    }

    // Validate email uniqueness if changed
    if (email && email !== user.email) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        return res.status(400).json({ message: 'Invalid email format' });
      }

      const existingUser = await User.findOne({ email });
      if (existingUser) {
        return res.status(400).json({ message: 'Email already in use' });
      }
      user.email = email;
    }

    // Update username if provided
    if (username) {
      user.username = username;
    }

    // Handle password update
    if (password && password.trim()) {
      // Validate password match
      if (password !== passwordConfirm) {
        return res.status(400).json({ message: 'Passwords do not match' });
      }

      // Validate password length
      if (password.length < 6) {
        return res.status(400).json({ message: 'Password must be at least 6 characters' });
      }

      // Hash new password
      const salt = await bcrypt.genSalt(10);
      user.password_hash = await bcrypt.hash(password, salt);
    }

    await user.save();

    return res.json({
      message: 'Profile updated successfully',
      user: {
        username: user.username,
        email: user.email,
        role: user.role
      }
    });
  } catch (err) {
    console.error('Profile update error:', err.message);
    return res.status(500).json({ message: 'Profile update failed' });
  }
};

module.exports = {
  getProfile,
  updateProfile
};
