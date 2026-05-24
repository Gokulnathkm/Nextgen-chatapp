require('dotenv').config();

const env = {
    port: process.env.PORT || 5000,
    mongoURI: process.env.MONGO_URI || 'mongodb://localhost:27017/nextgen-chat',
    jwtSecret: process.env.JWT_SECRET || 'fallback_secret',
    jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1h',
    uploadDir: process.env.UPLOAD_DIR || 'Uploads/',
    maxFileSize: parseInt(process.env.MAX_FILE_SIZE || '10485760', 10)
};

if (!env.mongoURI) {
    console.error('FATAL ERROR: MONGO_URI is not defined.');
    process.exit(1);
}
if (!env.jwtSecret) {
    console.error('FATAL ERROR: JWT_SECRET is not defined.');
    process.exit(1);
}

module.exports = env;