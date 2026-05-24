// authService.js
const User = require('../models/User');
const jwt = require('jsonwebtoken');
const { jwtSecret, jwtExpiresIn } = require('../config/env');
const logger = require('../utils/logger');

const generateToken = (id) => {
    return jwt.sign({ id }, jwtSecret, {
        expiresIn: jwtExpiresIn,
    });
};

exports.registerUser = async (username, email, password) => {
    // Check if user already exists
    let user = await User.findOne({ email });
    if (user) {
        throw new Error('User with that email already exists');
    }

    user = await User.findOne({ username });
    if (user) {
        throw new Error('User with that username already exists');
    }

    user = new User({ username, email, password });
    await user.save();

    logger.info(`User registered: ${user.email}`);
    return user;
};

exports.loginUser = async (email, password) => {
    const user = await User.findOne({ email }).select('+password'); // Select password explicitly
    if (!user) {
        throw new Error('Invalid credentials');
    }

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
        throw new Error('Invalid credentials');
    }

    // Update user status to online and lastOnline
    user.status = 'online';
    user.lastOnline = new Date();
    await user.save();

    const token = generateToken(user._id);

    logger.info(`User logged in: ${user.email}`);
    return { token, user: user.toObject() }; // Return user object without sensitive fields
};

// Potentially add functions for password reset, OAuth login, etc.