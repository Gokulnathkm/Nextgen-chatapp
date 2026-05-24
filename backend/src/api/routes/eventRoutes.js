const express = require('express');
const router = express.Router();
const protect = require('../../middlewares/authMiddleware');
const eventController = require('../controllers/eventController');

// Events CRUD
router.post('/', protect, eventController.createEvent);
router.get('/', protect, eventController.getEvents);
router.get('/:eventId', protect, eventController.getEventById);
router.put('/:eventId', protect, eventController.updateEvent);
router.delete('/:eventId', protect, eventController.deleteEvent);

// Event responses
router.post('/:eventId/respond', protect, eventController.respondToEvent);

// Polls
router.post('/polls', protect, eventController.createPoll);
router.post('/polls/:pollId/vote', protect, eventController.voteInPoll);

module.exports = router;