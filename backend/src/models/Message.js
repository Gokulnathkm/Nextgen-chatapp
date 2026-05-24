const mongoose = require('mongoose');

const MessageSchema = new mongoose.Schema({
    room: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Room',
        required: true
    },
    sender: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    content: {
        type: String,
        required: true,
        maxlength: 2000
    },
    contentType: {
        type: String,
        enum: ['text', 'image', 'video', 'file', 'event', 'game_move', 'bot_response'],
        default: 'text'
    },
    mediaUrl: {
        type: String
    },
    thumbnailUrl: {
        type: String
    },
    fileOriginalName: {
        type: String
    },
    edited: {
        type: Boolean,
        default: false
    },
    readBy: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }],
    deliveredTo: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }],
    reactions: [{
        userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        emoji: String
    }],
    replyTo: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Message',
        default: null
    },
    scheduledSendTime: {
        type: Date
    },
    isScheduled: {
        type: Boolean,
        default: false
    },
    translations: [{
        lang: String,
        text: String
    }]
}, {
    timestamps: true
});

MessageSchema.index({ room: 1, createdAt: -1 });

module.exports = mongoose.model('Message', MessageSchema);