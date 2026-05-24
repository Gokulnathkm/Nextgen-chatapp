// authController.js
const authService = require('../../services/authService');
const User = require('../../models/User'); // Import User model

exports.register = async (req, res, next) => {
    try {
        const { username, email, password } = req.body;
        const user = await authService.registerUser(username, email, password);
        res.status(201).json({ message: 'User registered successfully', userId: user._id });
    } catch (error) {
        next(error);
    }
};

exports.login = async (req, res, next) => {
    try {
        const { email, password } = req.body;
        const { token, user } = await authService.loginUser(email, password);
        res.status(200).json({ message: 'Logged in successfully', token, user: { id: user._id, username: user.username, email: user.email } });
    } catch (error) {
        next(error);
    }
};

exports.logout = (req, res) => {
    // For JWT, logout is often handled client-side by removing the token.
    // If using session-based authentication, you would destroy the session here.
    res.status(200).json({ message: 'Logged out successfully' });
};