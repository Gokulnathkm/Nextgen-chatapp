// chatController.js
const messageService = require('../../services/messageService');
const Room = require('../../models/Room');

exports.getMessages = async (req, res, next) => {
    try {
        const { roomId } = req.params;
        const { limit = 50, skip = 0 } = req.query;
        const messages = await messageService.getMessagesInRoom(roomId, parseInt(limit), parseInt(skip));
        res.status(200).json(messages);
    } catch (error) {
        next(error);
    }
};

exports.sendMessage = async (req, res, next) => {
    try {
        const { content, contentType = 'text' } = req.body;
        const { roomId } = req.params;
        const senderId = req.user.id;
        const message = await messageService.createMessage(roomId, senderId, content, contentType);
        res.status(201).json(message);
    } catch (error) {
        next(error);
    }
};

// --- THIS FUNCTION IS MODIFIED ---
exports.getRooms = async (req, res, next) => {
    try {
        const userId = req.user.id;
        // Find all rooms where the current user is a member
        const rooms = await Room.find({ members: userId })
            .populate('members', 'username avatar') // Populate member details
            .sort({ updatedAt: -1 }); // Show the most recently updated rooms first

        // Process rooms to dynamically set the name for private chats
        const processedRooms = rooms.map(room => {
            if (room.isPrivate) {
                // Find the member who is NOT the current user
                const otherMember = room.members.find(member => member._id.toString() !== userId);
                const roomObject = room.toObject(); // Convert Mongoose doc to a plain object to allow modification
                
                // Set the room's name to the other member's username
                // Provide a fallback name in case something goes wrong
                roomObject.name = otherMember ? otherMember.username : 'Private Chat';
                return roomObject;
            }
            // If it's a group chat, return it as is
            return room;
        });

        res.status(200).json(processedRooms);
    } catch (error) {
        next(error);
    }
};

exports.createRoom = async (req, res, next) => {
    const { name, members, isPrivate } = req.body;
    const creatorId = req.user.id;
    
    try {
        if (isPrivate && members.length === 1) {
            const otherUserId = members[0];
            const allMembers = [creatorId, otherUserId].sort();
            
            let room = await Room.findOne({
                isPrivate: true,
                members: { $all: allMembers, $size: 2 }
            }).populate('members', 'username avatar');

            if (room) {
                return res.status(200).json(room);
            }
        }

        const allNewMembers = [...new Set([...members, creatorId])];
        const newRoom = new Room({
            name: isPrivate ? 'Private Chat' : name,
            members: allNewMembers,
            isPrivate,
            creator: creatorId
        });

        await newRoom.save();
        const populatedRoom = await newRoom.populate('members', 'username avatar');
        res.status(201).json(populatedRoom);
    } catch (error) {
        next(error);
    }
};