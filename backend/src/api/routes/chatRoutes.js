const express = require('express');
const router = express.Router();
const protect = require('../../middlewares/authMiddleware');
const Room = require('../../models/Room');
const Message = require('../../models/Message');
const logger = require('../../utils/logger');

// Get all rooms for the authenticated user
router.get('/rooms', protect, async (req, res, next) => {
    try {
        const rooms = await Room.find({ members: req.user._id }).populate('members', 'username');
        res.status(200).json(rooms);
        logger.info(`Rooms fetched by ${req.user.username}`);
    } catch (err) {
        logger.error('Error fetching rooms:', err);
        next(err);
    }
});

// Create a private room
router.post('/rooms', protect, async (req, res, next) => {
    const { members, isPrivate } = req.body;
    try {
        const room = new Room({
            members: [...members, req.user._id],
            isPrivate,
            creator: req.user._id,
            name: isPrivate ? null : req.body.name
        });
        await room.save();
        await room.populate('members', 'username');
        res.status(201).json(room);
        logger.info(`Room created by ${req.user.username}`);
    } catch (err) {
        logger.error('Error creating room:', err);
        next(err);
    }
});

// Get messages for a room
router.get('/rooms/:roomId/messages', protect, async (req, res, next) => {
    try {
        const messages = await Message.find({ room: req.params.roomId })
            .populate('sender', 'username')
            .sort({ createdAt: 1 });
        res.status(200).json(messages);
        logger.info(`Messages fetched for room ${req.params.roomId} by ${req.user.username}`);
    } catch (err) {
        logger.error('Error fetching messages:', err);
        next(err);
    }
});

module.exports = router;