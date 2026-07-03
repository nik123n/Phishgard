const express = require('express');
const router = express.Router(); // This was missing!
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

// @route   POST /api/auth/register
// @desc    Register a new user
router.post('/register', async (req, res) => {
  try {
    const { username, email, password, role } = req.body;

    // Basic validation
    if (!username || !email || !password) {
      return res.status(400).json({ message: 'Please provide username, email and password.' });
    }

    // Sanitize
    const emailLower = email.toLowerCase().trim();
    const usernameTrimmed = username.trim();

    // Check if EMAIL already exists
    const emailExists = await User.findOne({ email: emailLower });
    if (emailExists) {
      return res.status(400).json({ message: 'An account with this email already exists.' });
    }

    // Check if USERNAME already exists
    const usernameExists = await User.findOne({ username: usernameTrimmed });
    if (usernameExists) {
      return res.status(400).json({ message: 'Username is already taken. Please choose a different one.' });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create User
    const user = new User({
      username: usernameTrimmed,
      email: emailLower,
      password_hash: hashedPassword,
      role: role || 'End User'
    });

    await user.save();

    // Return Token
    const token = jwt.sign(
      { id: user._id, email: user.email, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '1h' }
    );

    res.status(201).json({
      token,
      user: { id: user._id, username: user.username, email: user.email, role: user.role }
    });

  } catch (err) {
    console.error('Register error:', err.message);
    // Safety net: catch any leftover MongoDB duplicate key errors
    if (err.code === 11000) {
      const field = Object.keys(err.keyPattern || {})[0];
      const fieldName = field === 'username' ? 'Username' : field === 'email' ? 'Email' : 'Field';
      return res.status(400).json({ message: `${fieldName} is already taken.` });
    }
    res.status(500).json({ message: 'Server error. Please try again later.' });
  }
});

// @route   POST /api/auth/login
// @desc    Login with email OR username + password
router.post('/login', async (req, res) => {
  try {
    const { identifier, password } = req.body;

    if (!identifier || !password) {
      return res.status(400).json({ message: 'Please provide your email/username and password.' });
    }

    const identifierTrimmed = identifier.trim();

    // Detect whether the identifier looks like an email
    const isEmail = identifierTrimmed.includes('@');

    // Look up by email (case-insensitive) OR by username (case-insensitive)
    const user = isEmail
      ? await User.findOne({ email: identifierTrimmed.toLowerCase() })
      : await User.findOne({ username: { $regex: new RegExp(`^${identifierTrimmed}$`, 'i') } });

    if (!user) {
      return res.status(400).json({ message: 'Invalid credentials. Check your email/username and password.' });
    }

    // Check password
    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid credentials. Check your email/username and password.' });
    }

    // Issue token
    const token = jwt.sign(
      { id: user._id, email: user.email, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '1h' }
    );

    res.json({
      token,
      user: { id: user._id, username: user.username, email: user.email, role: user.role }
    });

  } catch (err) {
    console.error('Login error:', err.message);
    res.status(500).json({ message: 'Server error. Please try again later.' });
  }
});

// @route   POST /api/auth/guest-login
// @desc    Login as Guest (No credentials required)
router.post('/guest-login', async (req, res) => {
  try {
    const guestUser = {
      _id: "guest_id_" + Date.now(),
      username: "Guest User",
      email: "guest@pdp.temp",
      role: "Guest"
    };

    // Create a temporary token valid for configured duration
    const token = jwt.sign(
      { id: guestUser._id, email: guestUser.email, role: guestUser.role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '1h' }
    );

    res.json({ 
      token, 
      user: { 
        id: guestUser._id, 
        username: guestUser.username, 
        email: guestUser.email, 
        role: guestUser.role 
      } 
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error during Guest Login');
  }
});

module.exports = router;