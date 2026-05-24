// uploadMiddleware.js
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { uploadDir, maxFileSize } = require('../config/env');
const logger = require('../utils/logger');

// Ensure upload directory exists
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
    logger.info(`Created upload directory: ${uploadDir}`);
}

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadDir); // Files will be saved in the 'uploads/' directory
    },
    filename: (req, file, cb) => {
        // Generate a unique filename: fieldname-timestamp.ext
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
    }
});

const fileFilter = (req, file, cb) => {
    // Accept images and videos only for chat media, and common document types
    if (file.mimetype.startsWith('image/') || file.mimetype.startsWith('video/') ||
        file.mimetype === 'application/pdf' ||
        file.mimetype === 'application/msword' ||
        file.mimetype === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
        file.mimetype === 'application/vnd.ms-excel' ||
        file.mimetype === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' ||
        file.mimetype === 'application/zip' ||
        file.mimetype === 'text/plain') {
        cb(null, true);
    } else {
        cb(new Error('Unsupported file type!'), false);
    }
};

const upload = multer({
    storage: storage,
    limits: {
        fileSize: maxFileSize // 10MB default
    },
    fileFilter: fileFilter
});

module.exports = upload;