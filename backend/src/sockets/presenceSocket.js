// presenceSocket.js
const User = require('../models/User');
const logger = require('../utils/logger');

// Store active users and their sockets (could be multiple sockets per user)
const userSockets = new Map(); // Map: userId -> Set of socket.id

module.exports = (socket, io) => {
    const userId = socket.user.id;

    // Add current socket to user's active sockets
    if (!userSockets.has(userId)) {
        userSockets.set(userId, new Set());
    }
    userSockets.get(userId).add(socket.id);

    // Update user status to 'online' on connection
    User.findByIdAndUpdate(userId, { status: 'online', lastOnline: new Date() }, { new: true })
        .then(updatedUser => {
            if (updatedUser) {
                io.emit('user:online', { userId: updatedUser._id, username: updatedUser.username, avatar: updatedUser.avatar, status: 'online' });
                logger.info(`User ${updatedUser.username} is now online.`);
            }
        })
        .catch(err => logger.error(`Error updating user ${userId} to online: ${err.message}`));


    socket.on('disconnect', () => {
        // Remove this socket from the user's active sockets
        if (userSockets.has(userId)) {
            userSockets.get(userId).delete(socket.id);
            // If no more active sockets for this user, mark them offline
            if (userSockets.get(userId).size === 0) {
                userSockets.delete(userId); // Clean up map entry

                User.findByIdAndUpdate(userId, { status: 'offline', lastOnline: new Date() }, { new: true })
                    .then(updatedUser => {
                        if (updatedUser) {
                            io.emit('user:offline', { userId: updatedUser._id, username: updatedUser.username, avatar: updatedUser.avatar, status: 'offline' });
                            logger.info(`User ${updatedUser.username} is now offline.`);
                        }
                    })
                    .catch(err => logger.error(`Error updating user ${userId} to offline: ${err.message}`));
            }
        }
    });

    // Handle manual status updates
    socket.on('presence:setStatus', async ({ status }) => {
        try {
            const updatedUser = await User.findByIdAndUpdate(userId, { status, lastOnline: new Date() }, { new: true });
            if (updatedUser) {
                io.emit('user:statusUpdated', { userId: updatedUser._id, status: updatedUser.status });
                logger.info(`User ${updatedUser.username} set status to ${status}`);
            }
        } catch (error) {
            logger.error(`Error updating status for user ${userId}: ${error.message}`);
            socket.emit('presence:statusError', { message: 'Failed to update status.' });
        }
    });

    // Request for current presence status of users
    socket.on('presence:requestStatus', async (targetUserIds) => {
        try {
            const users = await User.find({ _id: { $in: targetUserIds } }).select('username avatar status');
            socket.emit('presence:currentStatus', users);
        } catch (error) {
            logger.error(`Error fetching presence for requested users: ${error.message}`);
            socket.emit('presence:statusError', { message: 'Failed to fetch user statuses.' });
        }
    });
};