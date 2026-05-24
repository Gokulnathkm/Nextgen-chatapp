// gameController.js
const gameService = require('../../services/gameService');
const logger = require('../../utils/logger');

exports.startGame = async (req, res, next) => {
    try {
        const { roomId, gameType, players } = req.body;
        const creatorId = req.user.id; // Assuming the user initiating the game is the creator

        // Ensure the creator is included in players if not already
        const allPlayers = [...new Set([...players, creatorId])];

        logger.info(`User ${creatorId} attempting to start ${gameType} game in room ${roomId} with players: ${allPlayers}`);

        const game = await gameService.createGame(roomId, gameType, allPlayers, creatorId);
        res.status(201).json(game);
    } catch (error) {
        logger.error(`Error starting game: ${error.message}`);
        next(error);
    }
};

exports.getGameHistory = async (req, res, next) => {
    try {
        const userId = req.user.id;
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        const games = await gameService.getGameHistory(userId, page, limit);
        res.status(200).json(games);
    } catch (error) {
        logger.error(`Error getting game history: ${error.message}`);
        next(error);
    }
};

exports.getGameStatus = async (req, res, next) => {
    try {
        const { gameId } = req.params;
        const game = await gameService.getGameById(gameId);
        if (!game) {
            return res.status(404).json({ message: 'Game not found' });
        }
        res.status(200).json(game);
    } catch (error) {
        logger.error(`Error getting game status for ${gameId}: ${error.message}`);
        next(error);
    }
};

exports.makeGameMove = async (req, res, next) => {
    try {
        const { gameId } = req.params;
        const { move } = req.body;
        const playerId = req.user.id; // Player making the move

        logger.info(`Player ${playerId} making move in game ${gameId}: ${JSON.stringify(move)}`);

        const updatedGame = await gameService.makeMove(gameId, playerId, move);
        res.status(200).json(updatedGame);
    } catch (error) {
        logger.error(`Error making game move in game ${gameId}: ${error.message}`);
        next(error);
    }
};

exports.endGame = async (req, res, next) => {
    try {
        const { gameId } = req.params;
        const userId = req.user.id; // User requesting to end the game (e.g., creator)

        logger.info(`User ${userId} attempting to end game ${gameId}`);

        await gameService.endGame(gameId, userId);
        res.status(200).json({ message: 'Game ended successfully' });
    } catch (error) {
        logger.error(`Error ending game ${gameId}: ${error.message}`);
        next(error);
    }
};

// Potentially add controllers for:
// - Listing active games in a room
// - Joining/leaving a game (if not handled by initial start)
// - Inviting players to a game