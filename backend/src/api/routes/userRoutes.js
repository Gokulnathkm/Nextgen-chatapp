const express = require('express');
const router = express.Router();
const protect = require('../../middlewares/authMiddleware');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const User = require('../../models/User');
const logger = require('../../utils/logger');

// Multer setup for avatar uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    // Save files under backend/src/Uploads to match static serving at '/Uploads'
    const uploadDir = path.join(__dirname, '../../../src/Uploads');
    if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    const ext = path.extname(file.originalname);
    cb(null, `avatar_${req.user._id}${ext}`);
  }
});
const upload = multer({ storage });

// Get all users except current
router.get('/', protect, async (req, res, next) => {
  try {
    const users = await User.find({ _id: { $ne: req.user._id } }).select('username email avatar');
    res.status(200).json({ success: true, data: users });
  } catch (err) { next(err); }
});

// Get single user profile
router.get('/:userId', protect, async (req, res, next) => {
  try {
    const user = await User.findById(req.params.userId).select('username email avatar bio createdAt');
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    res.status(200).json({ success: true, data: user });
  } catch (err) { next(err); }
});

// Update profile (username/bio)
router.put('/:userId', protect, async (req, res, next) => {
  try {
    if (req.user._id.toString() !== req.params.userId) return res.status(403).json({ success: false, message: 'Forbidden' });
    const { username, bio } = req.body;
    const user = await User.findById(req.params.userId);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    if (username) user.username = username;
    if (bio !== undefined) user.bio = bio;
    await user.save();
    res.status(200).json({ success: true, data: user });
  } catch (err) { next(err); }
});

// Upload / update avatar
router.patch('/:userId/avatar', protect, upload.single('avatar'), async (req, res, next) => {
  try {
    if (req.user._id.toString() !== req.params.userId) return res.status(403).json({ success: false, message: 'Forbidden' });
    const user = await User.findById(req.params.userId);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    // Save relative path; backend serves '/Uploads'
    user.avatar = `/Uploads/${req.file.filename}`;
    await user.save();
    res.status(200).json({ success: true, avatarUrl: user.avatar });
  } catch (err) { next(err); }
});

module.exports = router;
