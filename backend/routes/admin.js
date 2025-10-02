const express = require('express');
const GD = require('../models/GD');
const User = require('../models/User');
const auth = require('../middleware/auth');
const router = express.Router();

// Admin middleware
const adminAuth = async (req, res, next) => {
  if (req.user.email !== 'admin@gd.com') {
    return res.status(403).json({ message: 'Admin access required' });
  }
  next();
};

// Get all GDs (active and inactive)
router.get('/gds', auth, adminAuth, async (req, res) => {
  try {
    const gds = await GD.find().populate('moderator', 'name email').populate('participants', 'name email').sort({ createdAt: -1 });
    res.json(gds);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Get all users
router.get('/users', auth, adminAuth, async (req, res) => {
  try {
    const users = await User.find().select('-password').sort({ createdAt: -1 });
    res.json(users);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Force end GD
router.patch('/gds/:id/force-end', auth, adminAuth, async (req, res) => {
  try {
    const gd = await GD.findByIdAndUpdate(req.params.id, { isActive: false }, { new: true });
    res.json({ message: 'GD ended by admin' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;