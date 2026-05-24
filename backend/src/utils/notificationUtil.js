// notificationUtil.js
const { getIo } = require('../config/socketConfig');
const logger = require('./logger');

// This utility focuses on real-time notifications via websockets
// For push notifications (e.g., to mobile apps), you'd integrate a service like Firebase Cloud Messaging (FCM)

// Send a general notification to specific users
exports.sendUserNotification = (userId, message, type = 'info', payload = {}) => {
    const io = getIo();
    // This assumes each user's active sockets are somehow mapped to their userId
    // In socketConfig, you might maintain a Map<userId, Set<socketId>>
    // For simplicity here, we'll just emit to a private room for the user if they've joined it
    // Or iterate through known sockets for a user if `userSockets` map is exposed/accessible
    io.to(userId.toString()).emit('notification:user', { message, type, payload }); // Emit to user's private channel
    logger.debug(`Sent user notification to ${userId}: ${message}`);
};

// Send a notification to all members of a specific room (excluding sender if needed)
exports.sendRoomNotification = async (roomId, message, recipientIds = [], type = 'info', payload = {}) => {
    const io = getIo();
    // Emit to the room. Clients will filter if they are the sender.
    io.to(roomId.toString()).emit('notification:room', { roomId, message, type, payload });
    logger.debug(`Sent room notification to ${roomId}: ${message}`);

    // For push notifications, you would iterate recipientIds and send actual push notifications
    // recipientIds.forEach(id => {
    //     // Call FCM or other push service
    //     // sendPushNotification(id, message, payload);
    // });
};

// Send a specific notification related to an event
exports.sendEventNotification = (eventId, message, recipientIds = [], type = 'event', payload = {}) => {
    const io = getIo();
    // Emit to relevant users/rooms, potentially a specific event channel
    recipientIds.forEach(userId => {
        io.to(userId.toString()).emit('notification:event', { eventId, message, type, payload });
    });
    logger.debug(`Sent event notification for ${eventId}: ${message}`);
};