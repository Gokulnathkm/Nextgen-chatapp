const logger = require('../utils/logger');

const errorHandler = (err, req, res, next) => {
    const statusCode = res.statusCode === 200 ? 500 : res.statusCode;
    res.status(statusCode);
    logger.error(`Error: ${err.message}`, {
        stack: process.env.NODE_ENV === 'production' ? '🥞' : err.stack,
        method: req.method,
        path: req.path,
        ip: req.ip,
        user: req.user ? req.user._id : 'unauthenticated'
    });
    res.json({
        message: err.message,
        stack: process.env.NODE_ENV === 'production' ? null : err.stack
    });
};

const notFound = (req, res, next) => {
    const error = new Error(`Not Found - ${req.originalUrl}`);
    res.status(404);
    next(error);
};

module.exports = { errorHandler, notFound };