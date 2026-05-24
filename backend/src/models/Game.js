// Game.js
const mongoose = require('mongoose');

const GameSchema = new mongoose.Schema({
    gameType: {
        type: String,
        required: [true, 'Game type is required'],
        enum: ['tic-tac-toe', 'chess', 'checkers', 'custom'], // Extend as needed
    },
    room: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Room',
        required: true
    },
    players: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    }],
    creator: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    currentState: mongoose.Schema.Types.Mixed, // Flexible field to store the current state of the game (e.g., Tic-Tac-Toe board)
    moves: [{
        player: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        moveData: mongoose.Schema.Types.Mixed, // Specific move data for the game (e.g., { row: 0, col: 0 } for Tic-Tac-Toe)
        timestamp: { type: Date, default: Date.now }
    }],
    status: {
        type: String,
        enum: ['pending', 'active', 'finished', 'cancelled'],
        default: 'pending'
    },
    winner: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null
    },
    startTime: {
        type: Date,
        default: Date.now
    },
    endTime: {
        type: Date
    },
    settings: mongoose.Schema.Types.Mixed, // Game specific settings (e.g., board size, time limits)
}, {
    timestamps: true
});

module.exports = mongoose.model('Game', GameSchema);