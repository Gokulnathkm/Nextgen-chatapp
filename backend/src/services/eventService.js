// eventService.js
const Event = require('../models/Event');
const Room = require('../models/Room');
const notificationUtil = require('../utils/notificationUtil');
const logger = require('../utils/logger');

// Note: To avoid circular dependency warnings, we require socketConfig inside the functions that need it.

exports.createEvent = async (eventData) => {
    const { getIo } = require('../config/socketConfig');

    // Seed participants with creator as going
    let participants = [{ user: eventData.creator, status: 'going' }];

    // If a room is provided, invite all room members by default
    if (eventData.room) {
        const room = await Room.findById(eventData.room).select('members');
        if (room && Array.isArray(room.members)) {
            const creatorIdStr = eventData.creator.toString();
            const invited = room.members
                .filter(m => m.toString() !== creatorIdStr)
                .map(m => ({ user: m, status: 'invited' }));
            participants = [...participants, ...invited];
        }
    }

    const newEvent = new Event({ ...eventData, participants });
    await newEvent.save();

    const io = getIo();

    // Re-query populated for client display
    const populatedEvent = await Event.findById(newEvent._id)
        .populate('creator', 'username avatar')
        .populate('participants.user', 'username avatar');

    // Broadcast to all connected users so everyone can view/respond
    io.emit('event:new', populatedEvent);

    logger.info(`Event "${newEvent.title}" created by user ${newEvent.creator}`);
    return populatedEvent;
};

exports.getEvents = async (userId) => {
    const events = await Event.find({})
    .sort({ startTime: 1 })
    .populate('creator', 'username avatar')
    .populate('participants.user', 'username avatar');
    
    return events;
};

exports.getEventById = async (eventId) => {
    return await Event.findById(eventId)
        .populate('creator', 'username avatar')
        .populate('participants.user', 'username avatar');
};

exports.updateEvent = async (eventId, userId, updateData) => {
    const { getIo } = require('../config/socketConfig');
    const event = await Event.findById(eventId);
    if (!event || event.creator.toString() !== userId.toString()) {
        throw new Error('Event not found or user not authorized to update');
    }
    Object.assign(event, updateData);
    await event.save();

    const io = getIo();
    // Broadcast updates so all users see changes
    io.emit('event:updated', event);
    
    logger.info(`Event "${event.title}" (${eventId}) updated by user ${userId}`);
    return event;
};

exports.deleteEvent = async (eventId, userId) => {
    const { getIo } = require('../config/socketConfig');
    const event = await Event.findById(eventId);
    if (!event) {
        throw new Error('Event not found');
    }
    if (event.creator.toString() !== userId.toString()) {
        throw new Error('User not authorized to delete this event');
    }

    // Log the deletion attempt for debugging
    logger.info(`Attempting to delete event: ${event.title} (ID: ${eventId})`);

    const deleteResult = await Event.deleteOne({ _id: eventId });

    // Check if the deletion was successful
    if (deleteResult.deletedCount === 0) {
        logger.error(`Failed to delete event. Event ID ${eventId} not found.`);
        throw new Error('Failed to delete event. Please try again later.');
    }

    logger.info(`Event "${event.title}" (ID: ${eventId}) successfully deleted.`);

    const io = getIo();
    io.emit('event:deleted', eventId);
    
    logger.info(`Event "${event.title}" (${eventId}) deleted by user ${userId}`);
};


exports.respondToEvent = async (eventId, userId, status) => {
    const { getIo } = require('../config/socketConfig');
    const event = await Event.findById(eventId);
    if (!event) throw new Error('Event not found');
    const participantIndex = event.participants.findIndex(p => p.user.toString() === userId.toString());
    if (participantIndex > -1) {
        event.participants[participantIndex].status = status;
    } else {
        event.participants.push({ user: userId, status: status });
    }
    await event.save();
    const updatedEvent = await exports.getEventById(eventId);

    const io = getIo();
    // Broadcast participant updates so creator and others see responses
    io.emit('event:participantUpdate', updatedEvent);

    logger.info(`User ${userId} responded with "${status}" to event ${eventId}`);
    return updatedEvent;
};

exports.createPoll = async (roomId, creatorId, question, options) => {
    const { getIo } = require('../config/socketConfig');
    const pollOptions = options.map(optText => ({ text: optText, votes: [] }));

    const poll = new Event({
        title: `Poll: ${question.substring(0, 30)}...`,
        creator: creatorId,
        room: roomId,
        startTime: new Date(),
        isPoll: true,
        pollQuestion: question,
        pollOptions: pollOptions,
        status: 'active'
    });

    await poll.save();

    if (roomId) {
        const io = getIo();
        io.to(roomId.toString()).emit('event:newPoll', poll);
    }

    logger.info(`Poll created in room ${roomId} by user ${creatorId}`);
    return poll;
};

exports.voteInPoll = async (pollId, userId, optionId) => {
    const { getIo } = require('../config/socketConfig');
    const poll = await Event.findById(pollId);
    if (!poll || !poll.isPoll) {
        throw new Error('Poll not found');
    }
    if (poll.status !== 'active') {
        throw new Error('This poll is no longer active');
    }

    // Allow user to change their vote: remove previous votes from this user
    poll.pollOptions.forEach(option => {
        option.votes = option.votes.filter(voterId => voterId.toString() !== userId.toString());
    });

    // Add the new vote
    const targetOption = poll.pollOptions.find(opt => opt._id.toString() === optionId.toString());
    if (targetOption) {
        targetOption.votes.push(userId);
    } else {
        throw new Error('Invalid poll option');
    }

    await poll.save();
    
    if (poll.room) {
        const io = getIo();
        io.to(poll.room.toString()).emit('event:pollUpdated', poll);
    }

    logger.info(`User ${userId} voted in poll ${pollId}`);
    return poll;
};