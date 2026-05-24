// botService.js
const Bot = require('../models/Bot');
const Message = require('../models/Message');
const { getIo } = require('../config/socketConfig');
const logger = require('../utils/logger');
const translationService = require('./translationService');
const weatherService = require('./weatherService'); // Example external service for a weather bot
const schedulerService = require('./schedulerService'); // For reminder bots

exports.processBotCommand = async (roomId, userId, command, args) => {
    const io = getIo();
    let botResponse = `Unknown command: /${command}`;
    let botId; // Placeholder if we had specific bot instances

    logger.debug(`Processing bot command: ${command} with args ${JSON.stringify(args)}`);

    try {
        switch (command.toLowerCase()) {
            case 'echo':
                botResponse = args.join(' ');
                break;
            case 'help':
                // Fetch available bots and their commands
                const availableBots = await Bot.find({ isActive: true });
                botResponse = "Available commands:\n";
                availableBots.forEach(bot => {
                    botResponse += `**${bot.name}**:\n`;
                    bot.commands.forEach(cmd => {
                        botResponse += `  /${cmd.command}: ${cmd.description} (Usage: ${cmd.usage})\n`;
                    });
                });
                break;
            case 'weather':
                if (args.length === 0) {
                    botResponse = "Please provide a city. Usage: /weather [city]";
                } else {
                    const city = args.join(' ');
                    const weatherData = await weatherService.getWeather(city);
                    if (weatherData) {
                        botResponse = `Weather in ${city}: ${weatherData.temperature}°C, ${weatherData.description}. Humidity: ${weatherData.humidity}%.`;
                    } else {
                        botResponse = `Could not fetch weather for ${city}.`;
                    }
                }
                break;
            case 'remind':
                if (args.length < 2) {
                    botResponse = "Usage: /remind [time_in_minutes] [message]";
                } else {
                    const timeInMinutes = parseInt(args[0], 10);
                    const reminderMessage = args.slice(1).join(' ');
                    if (isNaN(timeInMinutes) || timeInMinutes <= 0) {
                        botResponse = "Invalid time. Please provide a positive number of minutes.";
                    } else {
                        const reminderTime = new Date(Date.now() + timeInMinutes * 60 * 1000);
                        await schedulerService.scheduleReminder(userId, roomId, reminderMessage, reminderTime);
                        botResponse = `Okay, I will remind you: "${reminderMessage}" in ${timeInMinutes} minutes.`;
                    }
                }
                break;
            case 'translate':
                if (args.length < 2) {
                    botResponse = "Usage: /translate [target_lang_code] [text_to_translate]";
                } else {
                    const targetLang = args[0];
                    const textToTranslate = args.slice(1).join(' ');
                    const translatedText = await translationService.translateText(textToTranslate, targetLang);
                    if (translatedText) {
                        botResponse = `Translated to ${targetLang}: "${translatedText}"`;
                    } else {
                        botResponse = `Failed to translate text to ${targetLang}.`;
                    }
                }
                break;
            // Add more bot commands here
            default:
                // Handle commands from specific, configured bots
                const bot = await Bot.findOne({ commands: { $elemMatch: { command: command.toLowerCase() } }, isActive: true });
                if (bot) {
                    botId = bot._id;
                    // Example: if a 'quote' bot has a '/quote random' command
                    if (bot.name === 'QuoteBot' && command.toLowerCase() === 'quote' && args[0] === 'random') {
                        // Implement logic for QuoteBot
                        botResponse = "Here's a random quote from the QuoteBot."; // Placeholder
                    } else {
                        botResponse = `Command '/${command}' is not fully implemented for ${bot.name}.`;
                    }
                }
                break;
        }

        // Save bot response as a message in the chat
        const botUser = await Bot.findOne({ name: 'ChatBot' }); // Assuming a generic chat bot user in the system
        const senderId = botUser ? botUser._id : null; // Link to a bot user, or a generic system user

        if (senderId) {
            const message = new Message({
                room: roomId,
                sender: senderId, // This should ideally be a special 'bot' user ID or a system ID
                content: botResponse,
                contentType: 'bot_response'
            });
            await message.save();

            // Populate sender details for consistent client rendering
            const populatedMessage = await message.populate('sender', 'username avatar').execPopulate();

            io.to(roomId).emit('chat:message', populatedMessage);
        } else {
            logger.warn('No generic bot user found to send response. Emitting directly.');
            io.to(roomId).emit('chat:botResponse', { roomId, botResponse, command, args });
        }


        return botResponse;
    } catch (error) {
        logger.error(`Error in botService.processBotCommand for command "${command}": ${error.message}`);
        throw new Error(`Bot encountered an error while processing "${command}": ${error.message}`);
    }
};

exports.getAvailableBots = async () => {
    return await Bot.find({ isActive: true }).select('-settings'); // Don't expose sensitive settings
};

exports.getBotDetails = async (botId) => {
    return await Bot.findById(botId).select('-settings');
};