const express = require('express');
const router = express.Router();
const protect = require('../../middlewares/authMiddleware');
const logger = require('../../utils/logger');

router.get('/', protect, async (req, res, next) => {
    try {
        res.status(200).json([]);
        logger.info(`Bots fetched by ${req.user.username}`);
    } catch (err) {
        logger.error('Error fetching bots:', err);
        next(err);
    }
});

module.exports = router;