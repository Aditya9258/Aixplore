const { MongoClient, ObjectId } = require('mongodb');
const bcrypt = require('bcryptjs');
const Config = require('../backend/config');

let client = null;
let db = null;
let memoryServer = null;

async function connectDb() {
    if (db) return db;

    // If MONGODB_URI is explicitly configured in backend/.env (or env), use it strictly without local fallback
    if (Config.HAS_CONFIGURED_MONGODB_URI) {
        client = new MongoClient(Config.MONGODB_URI, {
            serverSelectionTimeoutMS: 10000,
        });
        await client.connect();
        db = client.db(Config.MONGODB_DB_NAME);
        console.log('Connected to configured MONGODB_URI.');
        return db;
    }

    // No MONGODB_URI found: use local MongoDB (or embedded MongoMemoryServer if local mongod is not running)
    try {
        client = new MongoClient(Config.MONGODB_URI, {
            serverSelectionTimeoutMS: 2500,
        });
        await client.connect();
        db = client.db(Config.MONGODB_DB_NAME);
        console.log(`Connected to local MongoDB at ${Config.MONGODB_URI}.`);
        return db;
    } catch (primaryErr) {
        if (Config.IS_PRODUCTION) {
            throw primaryErr;
        }
        try {
            const { MongoMemoryServer } = require('mongodb-memory-server');
            memoryServer = await MongoMemoryServer.create();
            const uri = memoryServer.getUri();
            client = new MongoClient(uri);
            await client.connect();
            db = client.db(Config.MONGODB_DB_NAME);
            console.log('No MONGODB_URI configured and local mongod not running; started embedded MongoDB instance.');
            return db;
        } catch (fallbackErr) {
            throw primaryErr;
        }
    }
}

function getDb() {
    if (!db) {
        throw new Error('MongoDB is not initialized yet. Call initDb() first.');
    }
    return db;
}

async function closeDb() {
    if (client) {
        await client.close();
        client = null;
        db = null;
    }
    if (memoryServer) {
        await memoryServer.stop();
        memoryServer = null;
    }
}

async function initDb() {
    const database = await connectDb();

    const users = database.collection('users');
    const quizResults = database.collection('quiz_results');
    const exploredIndustries = database.collection('explored_industries');

    await users.createIndex({ email: 1 }, { unique: true });
    await quizResults.createIndex({ user_id: 1, created_at: -1 });
    await exploredIndustries.createIndex({ user_id: 1, industry_name: 1 }, { unique: true });

    if (!Config.ADMIN_PASSWORD) {
        if (Config.IS_PRODUCTION) {
            throw new Error('Set ADMIN_PASSWORD in your hosting provider environment variables.');
        }
        console.log('ADMIN_PASSWORD is not set; administrator account was not provisioned.');
        return database;
    }

    const passwordHash = await bcrypt.hash(Config.ADMIN_PASSWORD, 10);
    await users.updateOne(
        { email: Config.ADMIN_EMAIL },
        {
            $set: {
                name: 'System Administrator',
                email: Config.ADMIN_EMAIL,
                password: passwordHash,
                is_admin: true,
            },
            $setOnInsert: {
                created_at: new Date(),
            },
        },
        { upsert: true }
    );

    console.log(`MongoDB (${Config.MONGODB_DB_NAME}) initialized; admin account is ready.`);
    return database;
}

function toObjectId(id) {
    if (!id || !ObjectId.isValid(id)) return null;
    return new ObjectId(id);
}

module.exports = {
    connectDb,
    getDb,
    closeDb,
    initDb,
    toObjectId,
};
