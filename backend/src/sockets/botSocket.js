// botSocket.js
const botService = require('../services/botService');
const logger = require('../utils/logger');

module.exports = (socket, io) => {
    // Listen for bot commands from clients
    socket.on('bot:command', async ({ roomId, command, args }) => {
        try {
            logger.info(`User ${socket.user.username} sent bot command via socket: /${command} in room ${roomId}`);
            // The botService will handle processing the command and sending a message back to the room
            await botService.processBotCommand(roomId, socket.user.id, command, args);
        } catch (error) {
            logger.error(`Socket error processing bot command: ${error.message}`);
            socket.emit('bot:commandError', { message: `Bot command failed: ${error.message}` });
            // Optionally send an error message to the room via the bot too
            io.to(roomId).emit('chat:message', {
                room: roomId,
                sender: null, // System/bot user ID
                content: `Error processing your command /${command}: ${error.message}`,
                contentType: 'bot_response',
                createdAt: new Date()
            });
        }
    });

    // Future: Listen for bot configuration updates or interactions
    // socket.on('bot:configure', async ({ botId, configData }) => { ... });
};