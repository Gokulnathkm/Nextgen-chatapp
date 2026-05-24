const Agenda = require('agenda');
const { mongoURI } = require('../config/env');
const logger = require('../utils/logger');
const Message = require('../models/Message');
const { getIo } = require('../config/socketConfig');

const agenda = new Agenda({ db: { address: mongoURI, collection: 'agendaJobs' } });

agenda.define('sendMessage', async (job) => {
    const { messageId } = job.attrs.data;
    try {
        const message = await Message.findById(messageId);
        if (message && message.isScheduled && !message.deliveredTo.length) {
            message.isScheduled = false;
            await message.save();
            const io = getIo();
            const populatedMessage = await Message.findById(messageId).populate('sender', 'username avatar');
            io.to(message.room.toString()).emit('chat:message', populatedMessage);
            logger.info(`Scheduled message ${messageId} delivered.`);
        }
    } catch (error) {
        logger.error(`Failed to deliver scheduled message ${messageId}: ${error.message}`);
    }
});

const startAgenda = async () => {
    await agenda.start();
    logger.info('Agenda scheduler started.');
    process.on('SIGTERM', async () => {
        await agenda.stop();
        logger.info('Agenda stopped.');
        process.exit(0);
    });
};

exports.scheduleMessageDelivery = async (messageId, deliveryTime) => {
    await agenda.schedule(deliveryTime, 'sendMessage', { messageId: messageId.toString() });
    logger.debug(`Job 'sendMessage' scheduled for message ${messageId} at ${deliveryTime}`);
};

module.exports = { startAgenda };