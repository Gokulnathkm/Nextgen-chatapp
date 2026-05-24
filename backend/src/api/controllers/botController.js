// botController.js
const botService = require('../../services/botService');
const logger = require('../../utils/logger');

exports.sendBotCommand = async (req, res, next) => {
    try {
        const { roomId, command, args } = req.body;
        const userId = req.user.id; // User who sent the command

        logger.info(`User ${userId} sent bot command: ${command} with args: ${JSON.stringify(args)} in room ${roomId}`);

        const botResponse = await botService.processBotCommand(roomId, userId, command, args);

        res.status(200).json({ message: 'Bot command processed', response: botResponse });
    } catch (error) {
        logger.error(`Error processing bot command: ${error.message}`);
        next(error);
    }
};

exports.getAvailableBots = async (req, res, next) => {
    try {
        const bots = await botService.getAvailableBots();
        res.status(200).json(bots);
    } catch (error) {
        logger.error(`Error getting available bots: ${error.message}`);
        next(error);
    }
};

exports.getBotDetails = async (req, res, next) => {
    try {
        const { botId } = req.params;
        const bot = await botService.getBotDetails(botId);
        if (!bot) {
            return res.status(404).json({ message: 'Bot not found' });
        }
        res.status(200).json(bot);
    } catch (error) {
        logger.error(`Error getting bot details for ${botId}: ${error.message}`);
        next(error);
    }
};

// Add more controller methods for bot management (e.g., adding/removing bots to a room, configuring bots)
// exports.addBotToRoom = async (req, res, next) => { ... };
// exports.configureBot = async (req, res, next) => { ... };