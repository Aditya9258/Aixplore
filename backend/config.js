const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');

const envCandidates = [
    path.resolve(__dirname, '.env'),
    path.resolve(__dirname, '.ENV'),
    path.resolve(__dirname, '..', '.env'),
];
for (const envPath of envCandidates) {
    if (fs.existsSync(envPath)) {
        dotenv.config({ path: envPath });
        break;
    }
}

const isProduction = process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL || process.env.RENDER);

const configuredMongoUri = (
    process.env.MONGODB_URI ||
    process.env.MONGO_URI ||
    process.env.MONGO_URL ||
    process.env.MONOG_URI ||
    ''
).trim();

const Config = {
    PORT: parseInt(process.env.PORT || '5000', 10),
    SECRET_KEY: process.env.SECRET_KEY || 'aixplore-dev-secret-key-2026',
    IS_PRODUCTION: isProduction,

    HAS_CONFIGURED_MONGODB_URI: Boolean(configuredMongoUri),
    MONGODB_URI: configuredMongoUri || 'mongodb://127.0.0.1:27017',
    MONGODB_DB_NAME: (process.env.MONGODB_DB_NAME || 'ai_dailylife').trim(),

    GEMINI_API_KEY: (process.env.GEMINI_API_KEY || '').trim(),
    GEMINI_MODEL: (process.env.GEMINI_MODEL || 'gemini-3.8-flash').trim(),

    ADMIN_EMAIL: (process.env.ADMIN_EMAIL || 'team2mcaaids@gmail.com').trim().toLowerCase(),
    ADMIN_PASSWORD: process.env.ADMIN_PASSWORD || '',
    FRONTEND_URL: (process.env.FRONTEND_URL || '').trim().replace(/\/+$/, ''),

    SESSION_COOKIE_HTTPONLY: true,
    SESSION_COOKIE_SAMESITE: process.env.FRONTEND_URL ? 'none' : 'lax',
    SESSION_COOKIE_SECURE: isProduction || Boolean(process.env.FRONTEND_URL),
};

if (isProduction && !process.env.SECRET_KEY) {
    throw new Error('Set SECRET_KEY in your hosting provider environment variables.');
}

if (isProduction && !configuredMongoUri) {
    throw new Error('Set MONGODB_URI in your hosting provider environment variables.');
}

module.exports = Config;
