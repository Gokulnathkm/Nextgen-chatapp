// eventController.js
const eventService = require('../../services/eventService');
const logger = require('../../utils/logger');

exports.createEvent = async (req, res, next) => {
    try {
        const creator = req.user.id;
        const eventData = { ...req.body, creator };
        const event = await eventService.createEvent(eventData);
        res.status(201).json(event);
    } catch (error) {
        logger.error(`Error creating event: ${error.message}`);
        next(error);
    }
};

exports.getEvents = async (req, res, next) => {
    try {
        const userId = req.user.id;
        const events = await eventService.getEvents(userId);
        res.status(200).json(events);
    } catch (error) {
        logger.error(`Error getting events for user ${req.user.id}: ${error.message}`);
        next(error);
    }
};

exports.getEventById = async (req, res, next) => {
    try {
        const { eventId } = req.params;
        const event = await eventService.getEventById(eventId);
        if (!event) {
            return res.status(404).json({ message: 'Event not found' });
        }
        res.status(200).json(event);
    } catch (error) {
        next(error);
    }
};

exports.updateEvent = async (req, res, next) => {
    try {
        const { eventId } = req.params;
        const userId = req.user.id;
        const updatedEvent = await eventService.updateEvent(eventId, userId, req.body);
        res.status(200).json(updatedEvent);
    } catch (error) {
        next(error);
    }
};

exports.deleteEvent = async (req, res, next) => {
    try {
        const { eventId } = req.params;
        const userId = req.user.id;
        await eventService.deleteEvent(eventId, userId);
        res.status(204).send();
    } catch (error) {
        next(error);
    }
};

exports.respondToEvent = async (req, res, next) => {
    try {
        const { eventId } = req.params;
        const { status } = req.body;
        const userId = req.user.id;
        const event = await eventService.respondToEvent(eventId, userId, status);
        res.status(200).json(event);
    } catch (error) {
        next(error);
    }
};

exports.createPoll = async (req, res, next) => {
    try {
        const creator = req.user.id;
        const { roomId, question, options, duration } = req.body;
        const poll = await eventService.createPoll(roomId, creator, question, options, duration);
        res.status(201).json(poll);
    } catch (error) {
        next(error);
    }
};

exports.voteInPoll = async (req, res, next) => {
    try {
        const { pollId } = req.params;
        const { optionId } = req.body;
        const userId = req.user.id;
        const poll = await eventService.voteInPoll(pollId, userId, optionId);
        res.status(200).json(poll);
    } catch (error) {
        next(error);
    }
};