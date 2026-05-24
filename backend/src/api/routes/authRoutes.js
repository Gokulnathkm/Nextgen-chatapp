const express = require('express');
const router = express.Router();
const User = require('../../models/User');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const logger = require('../../utils/logger');
const { jwtSecret } = require('../../config/env');

// Register
router.post('/register', async (req, res, next) => {
    const { username, email, password } = req.body;
    try {
        let user = await User.findOne({ email });
        if (user) {
            return res.status(400).json({ message: 'User already exists' });
        }

        user = new User({ username, email, password });
        await user.save();

        const token = jwt.sign({ id: user._id }, jwtSecret, { expiresIn: '1h' });
        res.status(201).json({ token, user: { _id: user._id, username, email, avatar: user.avatar } });
        logger.info(`User registered: ${username}`);
    } catch (err) {
        logger.error('Registration error:', err);
        next(err);
    }
});

// Login
router.post('/login', async (req, res, next) => {
    const { email, password } = req.body;
    try {
        const user = await User.findOne({ email }).select('+password');
        if (!user) {
            return res.status(401).json({ message: 'Invalid credentials' });
        }

        const isMatch = await user.matchPassword(password);
        if (!isMatch) {
            return res.status(401).json({ message: 'Invalid credentials' });
        }

        const token = jwt.sign({ id: user._id }, jwtSecret, { expiresIn: '1h' });
        res.status(200).json({
            token,
            user: { _id: user._id, username: user.username, email: user.email, avatar: user.avatar }
        });
        logger.info(`User logged in: ${user.username}`);
    } catch (err) {
        logger.error('Login error:', err);
        next(err);
    }
});

module.exports = router;