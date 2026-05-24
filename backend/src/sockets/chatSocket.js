// chatSocket.js
const messageService = require('../services/messageService');
const logger = require('../utils/logger');
const notificationUtil = require('../utils/notificationUtil');

module.exports = (socket, io) => {
    // Join a room when the user explicitly does so or on initial connection if they are part of rooms
    socket.on('chat:joinRoom', async (roomId) => {
        socket.join(roomId);
        logger.info(`User ${socket.user.username} joined room ${roomId}`);
        // Optionally, emit a presence update or load recent messages here
        // io.to(roomId).emit('user:joinedRoom', { userId: socket.user.id, username: socket.user.username });
    });

    socket.on('chat:leaveRoom', async (roomId) => {
        socket.leave(roomId);
        logger.info(`User ${socket.user.username} left room ${roomId}`);
        // io.to(roomId).emit('user:leftRoom', { userId: socket.user.id, username: socket.user.username });
    });

    // Handle sending a new message
    socket.on('chat:sendMessage', async ({ roomId, content, contentType, mediaUrl, thumbnailUrl, fileOriginalName, scheduledSendTime, replyTo }) => {
        try {
            const message = await messageService.createMessage(
                roomId,
                socket.user.id,
                content,
                contentType,
                mediaUrl,
                thumbnailUrl,
                fileOriginalName,
                scheduledSendTime,
                replyTo
            );

            // If the message is scheduled, the service will handle scheduling and not emit immediately
            if (!message.isScheduled) {
                const populatedMessage = await message.populate('sender', 'username avatar').execPopulate();
                io.to(roomId).emit('chat:message', populatedMessage);

                // Send notification to other room members
                notificationUtil.sendRoomNotification(
                    roomId,
                    `${socket.user.username}: ${content.substring(0, 50)}...`,
                    // Exclude sender from recipients
                    (await socket.adapter.sockets(new Set([roomId]))).map(s => s.user.id).filter(id => id !== socket.user.id)
                );
            }

            logger.info(`User ${socket.user.username} sent message to room ${roomId}`);
        } catch (error) {
            logger.error(`Error sending message: ${error.message}`);
            socket.emit('chat:messageError', { message: error.message });
        }
    });

    // Handle message editing
    socket.on('chat:editMessage', async ({ messageId, newContent }) => {
        try {
            const updatedMessage = await messageService.editMessage(messageId, socket.user.id, newContent);
            const populatedMessage = await updatedMessage.populate('sender', 'username avatar').execPopulate();
            io.to(populatedMessage.room.toString()).emit('chat:messageUpdated', populatedMessage);
            logger.info(`User ${socket.user.username} edited message ${messageId}`);
        } catch (error) {
            logger.error(`Error editing message ${messageId}: ${error.message}`);
            socket.emit('chat:messageError', { message: error.message });
        }
    });

    // Handle message deletion
    socket.on('chat:deleteMessage', async ({ messageId, roomId }) => {
        try {
            await messageService.deleteMessage(messageId, socket.user.id);
            io.to(roomId).emit('chat:messageDeleted', messageId);
            logger.info(`User ${socket.user.username} deleted message ${messageId}`);
        } catch (error) {
            logger.error(`Error deleting message ${messageId}: ${error.message}`);
            socket.emit('chat:messageError', { message: error.message });
        }
    });

    // Typing indicator
    socket.on('chat:typing', ({ roomId, isTyping }) => {
        socket.to(roomId).emit('chat:typing', { userId: socket.user.id, username: socket.user.username, isTyping });
    });

    // Message read receipts
    socket.on('chat:messageRead', async ({ messageId, roomId }) => {
        try {
            await messageService.markMessageAsRead(messageId, socket.user.id);
            io.to(roomId).emit('chat:messageReadReceipt', { messageId, userId: socket.user.id });
        } catch (error) {
            logger.error(`Error marking message ${messageId} as read: ${error.message}`);
        }
    });

    // Message reactions
    socket.on('chat:addReaction', async ({ messageId, emoji }) => {
        try {
            const updatedMessage = await messageService.addReaction(messageId, socket.user.id, emoji);
            io.to(updatedMessage.room.toString()).emit('chat:messageReaction', {
                messageId: updatedMessage._id,
                reactions: updatedMessage.reactions
            });
        } catch (error) {
            logger.error(`Error adding reaction to message ${messageId}: ${error.message}`);
            socket.emit('chat:messageError', { message: error.message });
        }
    });
};