const express = require('express');
const router = express.Router();
const protect = require('../../middlewares/authMiddleware');
const gameController = require('../controllers/gameController');
const logger = require('../../utils/logger');

// List game history for the current user
router.get('/', protect, gameController.getGameHistory);

// Get game status by ID
router.get('/:gameId', protect, gameController.getGameStatus);

// Create a new game
router.post('/', protect, gameController.startGame);

// Record a move
router.post('/:gameId/move', protect, gameController.makeGameMove);

module.exports = router;