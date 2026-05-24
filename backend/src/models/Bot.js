// Bot.js
const mongoose = require('mongoose');

const BotSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'Bot name is required'],
        unique: true,
        trim: true
    },
    description: {
        type: String,
        maxlength: 500
    },
    avatar: {
        type: String,
        default: '/images/default-bot-avatar.png'
    },
    commands: [{ // List of commands the bot understands
        command: { type: String, required: true },
        description: String,
        usage: String,
        rolesAllowed: [{ type: String, enum: ['user', 'moderator', 'admin'], default: 'user' }]
    }],
    integrations: [{ // e.g., 'weather-api', 'translation-api'
        type: String
    }],
    isActive: {
        type: Boolean,
        default: true
    },
    settings: mongoose.Schema.Types.Mixed, // Flexible settings object for bot-specific configs
    creator: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }
}, {
    timestamps: true
});

module.exports = mongoose.model('Bot', BotSchema);