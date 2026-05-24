// messageService.js
const Message = require('../models/Message');
const Room = require('../models/Room');
const { getIo } = require('../config/socketConfig');
const logger = require('../utils/logger');
const translationService = require('./translationService');
const schedulerService = require('./schedulerService');

exports.createMessage = async (roomId, senderId, content, contentType = 'text', mediaUrl = null, thumbnailUrl = null, fileOriginalName = null, scheduledSendTime = null) => {
    const io = getIo();

    const messageData = {
        room: roomId,
        sender: senderId,
        content,
        contentType,
        mediaUrl,
        thumbnailUrl,
        fileOriginalName,
    };

    if (scheduledSendTime) {
        messageData.scheduledSendTime = scheduledSendTime;
        messageData.isScheduled = true;
    }

    const message = new Message(messageData);
    await message.save();

    // Update lastMessage in the Room
    await Room.findByIdAndUpdate(roomId, { lastMessage: message._id });

    // Handle translation if needed (e.g., if content is in a different language than sender's default)
    // This is a simplified example; a real implementation would check recipient preferences
    if (contentType === 'text') {
        // Asynchronous translation (don't block message sending)
        translationService.translateMessage(message._id.toString(), content, 'en') // Translate to English as a common base
            .then(translatedText => {
                if (translatedText && translatedText !== content) {
                    message.translations.push({ lang: 'en', text: translatedText });
                    message.save(); // Save updated message with translation
                }
            })
            .catch(err => logger.error(`Error translating message ${message._id}: ${err.message}`));
    }


    if (message.isScheduled) {
        await schedulerService.scheduleMessageDelivery(message._id, message.scheduledSendTime);
        logger.info(`Message ${message._id} scheduled for delivery at ${scheduledSendTime}`);
        // Do not emit immediately for scheduled messages
    } else {
        // Populate sender details before emitting
        const populatedMessage = await message.populate('sender', 'username avatar').execPopulate();
        io.to(roomId).emit('chat:message', populatedMessage);
        logger.info(`Message ${message._id} sent to room ${roomId}`);
    }

    return message;
};

exports.getMessagesInRoom = async (roomId, limit, skip) => {
    const messages = await Message.find({ room: roomId })
        .sort({ createdAt: -1 }) // Newest first
        .skip(skip)
        .limit(limit)
        .populate('sender', 'username avatar') // Populate sender details
        .populate('replyTo', 'content sender') // Populate replyTo message content and sender
        .lean(); // Return plain JavaScript objects

    return messages.reverse(); // Return in chronological order for chat display
};

exports.editMessage = async (messageId, userId, newContent) => {
    const message = await Message.findById(messageId);
    if (!message) {
        throw new Error('Message not found');
    }
    if (message.sender.toString() !== userId.toString()) {
        throw new Error('Not authorized to edit this message');
    }

    message.content = newContent;
    message.edited = true;
    await message.save();

    const io = getIo();
    io.to(message.room.toString()).emit('chat:messageUpdated', message);
    logger.info(`Message ${messageId} edited by user ${userId}`);
    return message;
};

exports.deleteMessage = async (messageId, userId) => {
    const message = await Message.findById(messageId);
    if (!message) {
        throw new Error('Message not found');
    }
    // Only sender or room admin can delete
    // For simplicity, only sender can delete for now
    if (message.sender.toString() !== userId.toString()) {
        // In a real app, also check if userId is an admin of the room
        throw new Error('Not authorized to delete this message');
    }

    await message.remove();

    const io = getIo();
    io.to(message.room.toString()).emit('chat:messageDeleted', messageId);
    logger.info(`Message ${messageId} deleted by user ${userId}`);
};

exports.markMessageAsRead = async (messageId, userId) => {
    const message = await Message.findById(messageId);
    if (message && !message.readBy.includes(userId)) {
        message.readBy.push(userId);
        await message.save();
        const io = getIo();
        io.to(message.room.toString()).emit('chat:messageRead', { messageId, userId });
    }
    return message;
};

exports.addReaction = async (messageId, userId, emoji) => {
    const message = await Message.findById(messageId);
    if (!message) {
        throw new Error('Message not found');
    }

    const existingReactionIndex = message.reactions.findIndex(
        r => r.userId.toString() === userId.toString() && r.emoji === emoji
    );

    if (existingReactionIndex > -1) {
        // User already reacted with this emoji, remove it (toggle)
        message.reactions.splice(existingReactionIndex, 1);
    } else {
        // Add new reaction
        message.reactions.push({ userId, emoji });
    }

    await message.save();
    const io = getIo();
    io.to(message.room.toString()).emit('chat:messageReaction', { messageId, userId, emoji, reactions: message.reactions });
    return message;
};