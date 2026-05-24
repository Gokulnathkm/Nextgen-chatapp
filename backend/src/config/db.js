const mongoose = require('mongoose');
const { mongoURI } = require('./env');
const logger = require('../utils/logger');

const connectDB = async () => {
    try {
        await mongoose.connect(mongoURI, {});
        logger.info('MongoDB Connected...');
    } catch (err) {
        logger.error(`Error connecting to MongoDB: ${err.message}`);
        process.exit(1);
    }
};

module.exports = connectDB;