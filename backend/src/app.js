const express = require('express');
const http = require('http');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const mongoSanitize = require('express-mongo-sanitize');
const xss = require('xss-clean');
const hpp = require('hpp');
const { port } = require('./config/env');
const connectDB = require('./config/db');
const { initializeSocket } = require('./config/socketConfig');
const { errorHandler, notFound } = require('./middlewares/errorMiddleware');
const { startAgenda } = require('./services/schedulerService');
const logger = require('./utils/logger');
const path = require('path');

// --- Routes ---
const authRoutes = require('./api/routes/authRoutes');
const userRoutes = require('./api/routes/userRoutes');
const chatRoutes = require('./api/routes/chatRoutes');
const eventRoutes = require('./api/routes/eventRoutes');
const botRoutes = require('./api/routes/botRoutes');
const gameRoutes = require('./api/routes/gameRoutes');

// --- Express App Setup ---
const app = express();
const server = http.createServer(app);

// Connect to MongoDB
connectDB();

// Initialize Socket.io
initializeSocket(server);

// Start Agenda job scheduler
startAgenda();

// --- Security Middlewares ---
app.use(cors({
    origin: [
        "http://localhost:4200",
        "https://nextgen-chatapp.vercel.app"
    ],
    credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Data sanitization
app.use(mongoSanitize());
app.use(xss());
app.use(hpp());

// Rate limiting
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100,
    message: 'Too many requests from this IP, please try again after 15 minutes'
});
app.use('/api', limiter);

// Serve Static Files
app.use('/Uploads', express.static(path.join(__dirname, 'Uploads')));

// --- API Routes ---
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/bots', botRoutes);
app.use('/api/games', gameRoutes);

// Health Check
app.get('/api/health', (req, res) => {
    res.status(200).json({ status: 'UP', message: 'Service is running' });
});

// --- Error Handling Middlewares (MUST BE LAST) ---
app.use(notFound);
app.use(errorHandler);

// --- Start Server ---
server.listen(port, () => {
    logger.info(`Server running on port ${port} in ${process.env.NODE_ENV} mode.`);
});

module.exports = app;