// Event.js (Continued)
const mongoose = require('mongoose');

const EventSchema = new mongoose.Schema({
    title: {
        type: String,
        required: [true, 'Event title is required'],
        trim: true,
        maxlength: 100
    },
    description: {
        type: String,
        maxlength: 1000
    },
    creator: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    room: { // The chat room where this event was created or is relevant
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Room'
    },
    startTime: {
        type: Date,
        required: [true, 'Event start time is required']
    },
    endTime: {
        type: Date
    },
    location: {
        type: String,
        maxlength: 200
    },
    participants: [{
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        status: {
            type: String,
            enum: ['going', 'not_going', 'maybe', 'invited'],
            default: 'invited'
        }
    }],
    reminders: [{ // Array of reminder times
        type: Date
    }],
    // For polls integrated into events or as standalone
    isPoll: {
        type: Boolean,
        default: false
    },
    pollQuestion: {
        type: String,
        maxlength: 500
    },
    pollOptions: [{
        _id: false, // Don't create an _id for subdocuments if not explicitly needed
        text: String,
        votes: [{
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        }]
    }],
    pollEndsAt: {
        type: Date
    },
    status: {
        type: String,
        enum: ['scheduled', 'active', 'completed', 'cancelled'],
        default: 'scheduled'
    }
}, {
    timestamps: true
});

module.exports = mongoose.model('Event', EventSchema);