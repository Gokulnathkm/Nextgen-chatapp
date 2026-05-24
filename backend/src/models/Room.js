const mongoose = require('mongoose');

const RoomSchema = new mongoose.Schema({
    name: {
        type: String,
        trim: true,
        maxlength: 100
    },
    isPrivate: {
        type: Boolean,
        default: false
    },
    members: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }],
    creator: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    lastMessage: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Message'
    },
    description: {
        type: String,
        maxlength: 500
    },
    avatar: {
        type: String,
        default: '/Uploads/default-room-avatar.png'
    },
    settings: {
        muteNotifications: { type: Boolean, default: false }
    },
    isChannel: {
        type: Boolean,
        default: false
    },
    channelType: {
        type: String,
        enum: ['public', 'private'],
        default: 'public'
    }
}, {
    timestamps: true
});

RoomSchema.index({ members: 1, isPrivate: 1 });

module.exports = mongoose.model('Room', RoomSchema);