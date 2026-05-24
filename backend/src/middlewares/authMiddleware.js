const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { jwtSecret } = require('../config/env');
const logger = require('../utils/logger');

const protect = async (req, res, next) => {
    let token;

    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
        try {
            token = req.headers.authorization.split(' ')[1];
            const decoded = jwt.verify(token, jwtSecret);
            req.user = await User.findById(decoded.id).select('-password');
            if (!req.user) {
                logger.warn(`Auth failed: User ID ${decoded.id} not found.`);
                return res.status(401).json({ message: 'Not authorized, user not found' });
            }
            next();
        } catch (error) {
            logger.error(`Auth failed: Invalid token - ${error.message}`);
            return res.status(401).json({ message: 'Not authorized, token failed' });
        }
    } else {
        logger.warn('Auth failed: No token provided');
        return res.status(401).json({ message: 'Not authorized, no token' });
    }
};

const authorizeRoles = (...roles) => {
    return (req, res, next) => {
        if (!req.user || !roles.some(role => req.user.roles.includes(role))) {
            logger.warn(`Access denied for user ${req.user?.username}: Required roles ${roles}`);
            return res.status(403).json({ message: 'Forbidden: You do not have permission to perform this action.' });
        }
        next();
    };
};

module.exports = protect;
module.exports.authorizeRoles = authorizeRoles;