const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const logger = require('../utils/logger');
const User = require('../models/User');
const Message = require('../models/Message');
const { jwtSecret } = require('../config/env');

let io;

function initializeSocket(server) {
    io = new Server(server, {
        cors: {
            origin: process.env.FRONTEND_URL || 'http://localhost:4200',
            credentials: true
        }
    });

    // Socket.IO Authentication Middleware
    io.use(async (socket, next) => {
        const token = socket.handshake.auth.token;
        if (!token) {
            logger.error('Socket authentication error: No token provided');
            return next(new Error('Authentication error: No token provided'));
        }

        try {
            const decoded = jwt.verify(token, jwtSecret);
            const user = await User.findById(decoded.id).select('username');
            if (!user) {
                logger.error('Socket authentication error: User not found');
                return next(new Error('Authentication error: User not found'));
            }
            socket.user = user;
            next();
        } catch (err) {
            logger.error('Socket authentication error:', err);
            return next(new Error('Authentication error: Invalid token'));
        }
    });

    // Socket.IO Connection Handler
    io.on('connection', (socket) => {
        logger.info(`User connected: ${socket.user.username} (${socket.id})`);

        // Join Room
        socket.on('chat:joinRoom', (roomId) => {
            socket.join(roomId);
            logger.info(`User ${socket.user.username} joined room ${roomId}`);
        });

        // Leave Room
        socket.on('chat:leaveRoom', (roomId) => {
            socket.leave(roomId);
            logger.info(`User ${socket.user.username} left room ${roomId}`);
        });

        // Send Message
        socket.on('chat:sendMessage', async ({ roomId, content, contentType }) => {
            try {
                const message = new Message({
                    room: roomId,
                    sender: socket.user._id,
                    content,
                    contentType
                });
                await message.save();
                const populatedMessage = await message.populate('sender', 'username');
                io.to(roomId).emit('chat:message', populatedMessage);
                logger.info(`Message sent to room ${roomId} by ${socket.user.username}`);
            } catch (err) {
                logger.error('Error sending message:', err);
            }
        });

        // Typing Status
        socket.on('chat:typing', ({ roomId, isTyping }) => {
            io.to(roomId).emit('chat:typing', {
                roomId,
                username: socket.user.username,
                isTyping
            });
        });

        // Test event to verify socket communication
        socket.on('test:ping', (data) => {
            logger.info(`Test ping from ${socket.user.username}: ${data}`);
            socket.emit('test:pong', `Pong from server to ${socket.user.username}`);
        });

        // Call signaling
        socket.on('call:signaling', (data) => {
            logger.info(`Call signaling from ${socket.user.username} (${socket.user._id}) to ${data.to}: ${data.type}`);
            
            // Log all connected users for debugging
            const connectedUsers = Array.from(io.sockets.sockets.values())
                .map(s => ({ id: s.user?._id?.toString(), username: s.user?.username }))
                .filter(u => u.id);
            logger.info('Connected users:', connectedUsers);
            
            // Forward the signaling message to the target user
            // Try multiple ways to find the target user
            let targetSocket = null;
            
            // Method 1: Direct string comparison
            targetSocket = Array.from(io.sockets.sockets.values())
                .find(s => s.user && s.user._id.toString() === data.to.toString());
            
            // Method 2: Try without toString() on target
            if (!targetSocket) {
                targetSocket = Array.from(io.sockets.sockets.values())
                    .find(s => s.user && s.user._id.toString() === data.to);
            }
            
            // Method 3: Try without toString() on socket user
            if (!targetSocket) {
                targetSocket = Array.from(io.sockets.sockets.values())
                    .find(s => s.user && s.user._id == data.to);
            }
            
            // Method 4: Try with loose comparison
            if (!targetSocket) {
                targetSocket = Array.from(io.sockets.sockets.values())
                    .find(s => s.user && String(s.user._id) === String(data.to));
            }
            
            // Map payload type => socket event expected by clients
            const typeToEvent = {
                'call-invitation': 'call:invitation',
                'offer': 'call:offer',
                'answer': 'call:answer',
                'ice-candidate': 'call:ice-candidate',
                'call-accepted': 'call:accepted',
                'call-rejected': 'call:rejected',
                'call-ended': 'call:ended',
            };

            const eventName = typeToEvent[data.type] || `call:${data.type}`;

            if (targetSocket) {
                // Emit the specific event type to the target user
                targetSocket.emit(eventName, {
                    ...data,
                    from: socket.user._id.toString()
                });
                logger.info(`Forwarded ${eventName} to user ${data.to} (${targetSocket.user.username})`);
            } else {
                logger.warn(`Target user ${data.to} not found for call signaling. Available users: ${connectedUsers.map(u => u.id).join(', ')}`);
                // For testing: broadcast to all users if target not found
                logger.info('Broadcasting call event to all users for testing');
                io.emit(eventName, {
                    ...data,
                    from: socket.user._id.toString()
                });
                logger.info(`Broadcasted ${eventName} to all users`);
            }

            // Additionally, for invitations, also notify the room (excluding sender)
            if (data.type === 'call-invitation' && data.roomId) {
                socket.to(data.roomId.toString()).emit('call:invitation', {
                    ...data,
                    from: socket.user._id.toString()
                });
                logger.info(`Also emitted call:invitation to room ${data.roomId} (excluding sender)`);
            }
        });

        // Game invitation handling is implemented in gameSocket and targets only the recipient

        // Disconnect
        socket.on('disconnect', () => {
            logger.info(`User disconnected: ${socket.user.username} (${socket.id})`);
        });

        // Attach gameSocket handlers
        require('../sockets/gameSocket')(socket, io);
    });

    return io;
}

function getIo() {
    if (!io) {
        throw new Error('Socket.io not initialized');
    }
    return io;
}

module.exports = { initializeSocket, getIo };