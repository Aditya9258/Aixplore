const fs = require('fs');
const path = require('path');
const express = require('express');
const session = require('express-session');
const bcrypt = require('bcryptjs');

const Config = require('./config');
const { getDb, initDb, toObjectId } = require('../database/database');

const PROJECT_ROOT = path.resolve(__dirname, '..');
const DIST_DIR = path.join(PROJECT_ROOT, 'frontend', 'dist');

const VALID_INDUSTRIES = [
    'Education',
    'Healthcare',
    'Banking',
    'Transportation',
    'Entertainment',
    'Software Development',
];

const app = express();

// Trust Render's reverse proxy so secure session cookies work over HTTPS
app.set('trust proxy', 1);

// Middleware
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
if (Config.FRONTEND_URL) {
    app.use((req, res, next) => {
        const allowed = Config.FRONTEND_URL.split(',').map((u) => u.trim()).filter(Boolean);
        const origin = req.headers.origin;
        if (origin && allowed.includes(origin)) {
            res.setHeader('Access-Control-Allow-Origin', origin);
            res.setHeader('Access-Control-Allow-Credentials', 'true');
            res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
            res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
        }
        if (req.method === 'OPTIONS') return res.sendStatus(204);
        return next();
    });
}
if (fs.existsSync(DIST_DIR)) {
    app.use(express.static(DIST_DIR));
    app.get(/^\/(?!api\/|healthz$)[^.]*$/, (req, res) => {
        res.sendFile(path.join(DIST_DIR, 'index.html'));
    });
}

const sessionConfig = {
    secret: Config.SECRET_KEY,
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: Config.SESSION_COOKIE_HTTPONLY,
        sameSite: Config.SESSION_COOKIE_SAMESITE,
        secure: Config.SESSION_COOKIE_SECURE,
    },
};

if (Config.IS_PRODUCTION && Config.HAS_CONFIGURED_MONGODB_URI) {
    const connectMongo = require('connect-mongo');
    const MongoStore = connectMongo.MongoStore || connectMongo.default || connectMongo;
    sessionConfig.store = MongoStore.create({
        mongoUrl: Config.MONGODB_URI,
        dbName: Config.MONGODB_DB_NAME,
    });
}

app.use(session(sessionConfig));

// Flash helper & global template variables
function pushFlash(req, message, category = 'info') {
    if (!req.session.flashes) req.session.flashes = [];
    req.session.flashes.push([category, message]);
}

app.use((req, res, next) => {
    res.locals.current_year = new Date().getFullYear();
    res.locals.current_user = req.session.user_id
        ? {
              id: req.session.user_id,
              name: req.session.user_name,
              email: req.session.user_email,
              is_admin: Boolean(req.session.is_admin),
          }
        : null;
    res.locals.request = { endpoint: '' };
    res.locals.get_flashed_messages = () => {
        const msgs = req.session.flashes || [];
        req.session.flashes = [];
        return msgs;
    };
    next();
});

function setEndpoint(endpoint) {
    return (req, res, next) => {
        res.locals.request = { endpoint };
        next();
    };
}

function loginRequired(req, res, next) {
    if (!req.session.user_id) {
        pushFlash(req, 'Please log in to access this page.', 'warning');
        return res.redirect('/login');
    }
    return next();
}

function adminRequired(req, res, next) {
    if (!req.session.user_id || !req.session.is_admin) {
        pushFlash(req, 'Administrator privileges required. Please log in as an administrator.', 'warning');
        return res.redirect('/admin/login');
    }
    return next();
}

function formatDate(dt, includeTime = false) {
    if (!dt) return 'Recent';
    const d = dt instanceof Date ? dt : new Date(dt);
    if (Number.isNaN(d.getTime())) return String(dt);
    if (includeTime) {
        return d.toLocaleString('en-US', {
            month: 'short',
            day: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        });
    }
    return d.toLocaleDateString('en-US', { month: 'long', day: '2-digit', year: 'numeric' });
}

function buildIndustriesList(exploredIndustries) {
    return [
        {
            id: 'education',
            name: 'Education',
            icon: 'graduation-cap',
            description: 'AI-driven personalized learning, smart tutoring, predictive grading, and automated student feedback systems.',
            explored: exploredIndustries.includes('Education'),
        },
        {
            id: 'healthcare',
            name: 'Healthcare',
            icon: 'hospital',
            description: 'AI medical imaging, precision diagnostics, drug formulation, and real-time patient monitoring analytics.',
            explored: exploredIndustries.includes('Healthcare'),
        },
        {
            id: 'banking',
            name: 'Banking',
            icon: 'university',
            description: 'Real-time financial fraud detection, credit risk scoring, algorithmic underwriting, and 24/7 AI banking advisors.',
            explored: exploredIndustries.includes('Banking'),
        },
        {
            id: 'transportation',
            name: 'Transportation',
            icon: 'car',
            description: 'Autonomous driving fleets, predictive traffic lights, intelligent route dispatching, and predictive maintenance.',
            explored: exploredIndustries.includes('Transportation'),
        },
        {
            id: 'entertainment',
            name: 'Entertainment',
            icon: 'film',
            description: 'Personalized media recommendation algorithms, generative media, procedural game NPC logic, and audio mastering.',
            explored: exploredIndustries.includes('Entertainment'),
        },
        {
            id: 'software',
            name: 'Software Development',
            icon: 'code',
            description: 'Intelligent code generation, automated test suite synthesis, security vulnerability scanning, and semantic documentation.',
            explored: exploredIndustries.includes('Software Development'),
        },
    ];
}

function apiLoginRequired(req, res, next) {
    if (!req.session.user_id) {
        return res.status(401).json({ success: false, message: 'Authentication required.' });
    }
    return next();
}

function apiAdminRequired(req, res, next) {
    if (!req.session.user_id || !req.session.is_admin) {
        return res.status(403).json({ success: false, message: 'Administrator privileges required.' });
    }
    return next();
}

// ==========================================
// React SPA JSON API Endpoints
// ==========================================

app.get('/api/me', (req, res) => {
    if (!req.session.user_id) {
        return res.json({ user: null });
    }
    return res.json({
        user: {
            id: req.session.user_id,
            name: req.session.user_name,
            email: req.session.user_email,
            is_admin: Boolean(req.session.is_admin),
        },
    });
});

app.post('/api/auth/login', async (req, res) => {
    const email = ((req.body && req.body.email) || '').trim().toLowerCase();
    const password = (req.body && req.body.password) || '';
    const remember = Boolean(req.body && req.body.remember);

    if (!email || !password) {
        return res.status(400).json({ success: false, message: 'Please provide both email and password.' });
    }

    try {
        const user = await getDb().collection('users').findOne({ email });
        if (user && (await bcrypt.compare(password, user.password))) {
            req.session.user_id = String(user._id);
            req.session.user_name = user.name;
            req.session.user_email = user.email;
            req.session.is_admin = Boolean(user.is_admin);
            if (remember) {
                req.session.cookie.maxAge = 30 * 24 * 60 * 60 * 1000;
            }
            return res.json({
                success: true,
                message: `Welcome back, ${user.name}!`,
                user: {
                    id: req.session.user_id,
                    name: user.name,
                    email: user.email,
                    is_admin: Boolean(user.is_admin),
                },
            });
        }
        return res.status(401).json({ success: false, message: 'Invalid email or password. Please try again.' });
    } catch (err) {
        return res.status(500).json({ success: false, message: 'Unable to log in right now.' });
    }
});

app.post('/api/auth/signup', async (req, res) => {
    const name = ((req.body && req.body.name) || '').trim();
    const email = ((req.body && req.body.email) || '').trim().toLowerCase();
    const password = (req.body && req.body.password) || '';
    const confirmPassword = (req.body && req.body.confirm_password) || '';

    if (!name || !email || !password || !confirmPassword) {
        return res.status(400).json({ success: false, message: 'All fields are required.' });
    }
    if (!/^[\w.-]+@[\w.-]+\.\w+$/.test(email)) {
        return res.status(400).json({ success: false, message: 'Please enter a valid email address.' });
    }
    if (password.length < 6) {
        return res.status(400).json({ success: false, message: 'Password must be at least 6 characters long.' });
    }
    if (password !== confirmPassword) {
        return res.status(400).json({ success: false, message: 'Passwords do not match.' });
    }

    try {
        const users = getDb().collection('users');
        const existing = await users.findOne({ email });
        if (existing) {
            return res.status(409).json({ success: false, message: 'An account with this email already exists. Please log in.' });
        }
        const hashedPassword = await bcrypt.hash(password, 10);
        await users.insertOne({
            name,
            email,
            password: hashedPassword,
            is_admin: false,
            created_at: new Date(),
        });
        return res.status(201).json({
            success: true,
            message: 'Registration successful! You can now log in with your credentials.',
        });
    } catch (err) {
        return res.status(500).json({ success: false, message: 'Registration failed. Please try again.' });
    }
});

app.post('/api/auth/logout', (req, res) => {
    req.session.destroy(() => {
        res.json({ success: true, message: 'You have been logged out successfully.' });
    });
});

app.post('/api/admin/login', async (req, res) => {
    const email = ((req.body && req.body.email) || '').trim().toLowerCase();
    const password = (req.body && req.body.password) || '';
    if (!email || !password) {
        return res.status(400).json({ success: false, message: 'Please enter administrator email and password.' });
    }

    const user = await getDb().collection('users').findOne({ email });
    if (user && user.is_admin && (await bcrypt.compare(password, user.password))) {
        req.session.user_id = String(user._id);
        req.session.user_name = user.name;
        req.session.user_email = user.email;
        req.session.is_admin = true;
        return res.json({
            success: true,
            message: `Logged in as Administrator: ${user.name}`,
            user: {
                id: req.session.user_id,
                name: user.name,
                email: user.email,
                is_admin: true,
            },
        });
    }
    return res.status(401).json({ success: false, message: 'Invalid administrator credentials.' });
});

app.get('/api/profile', apiLoginRequired, async (req, res) => {
    const email = (req.session.user_email || '').trim().toLowerCase();
    const user = email ? await getDb().collection('users').findOne({ email }) : null;
    if (!user) {
        return res.status(404).json({ success: false, message: 'Account not found.' });
    }
    return res.json({
        success: true,
        profile_user: {
            name: user.name || req.session.user_name || 'User',
            email: user.email || email,
            role: user.is_admin ? 'Administrator' : 'Student',
            auth_method: user.auth_provider || 'Email and password',
            joined_date: user.created_at ? formatDate(user.created_at, false) : 'Not available',
        },
    });
});

app.get('/api/dashboard', apiLoginRequired, async (req, res) => {
    const userId = String(req.session.user_id);
    const db = getDb();
    const exploredDocs = await db.collection('explored_industries').find({ user_id: userId }).toArray();
    const exploredIndustries = exploredDocs.map((d) => d.industry_name);
    const quizResults = await db.collection('quiz_results').find({ user_id: userId }).sort({ created_at: -1 }).toArray();

    const latestQuiz = quizResults[0] || null;
    const highestScore = quizResults.length ? Math.max(...quizResults.map((r) => r.score)) : 0;
    const totalQuestions = latestQuiz ? latestQuiz.total_questions : 15;

    return res.json({
        success: true,
        industries: buildIndustriesList(exploredIndustries),
        total_explored: exploredIndustries.length,
        total_quiz_attempts: quizResults.length,
        latest_quiz: latestQuiz,
        highest_score: highestScore,
        total_questions: totalQuestions,
    });
});

app.get('/api/explorer', apiLoginRequired, async (req, res) => {
    const userId = String(req.session.user_id);
    const exploredDocs = await getDb().collection('explored_industries').find({ user_id: userId }).toArray();
    return res.json({
        success: true,
        explored: exploredDocs.map((d) => d.industry_name),
    });
});

app.get('/api/admin/dashboard', apiAdminRequired, async (req, res) => {
    const db = getDb();
    const students = await db.collection('users').find({ is_admin: { $ne: true } }).sort({ created_at: -1 }).toArray();
    const studentRecords = [];

    for (const s of students) {
        const sId = String(s._id);
        const sQuizzes = await db.collection('quiz_results').find({ user_id: sId }).sort({ created_at: -1 }).toArray();
        const sExplored = await db.collection('explored_industries').find({ user_id: sId }).toArray();
        const highestScore = sQuizzes.length ? Math.max(...sQuizzes.map((q) => q.score)) : null;
        const latestQuiz = sQuizzes[0] || null;

        studentRecords.push({
            id: sId,
            name: s.name || 'Unknown',
            email: s.email || '',
            created_at: formatDate(s.created_at, true),
            quiz_count: sQuizzes.length,
            highest_score: highestScore,
            total_questions: latestQuiz ? latestQuiz.total_questions : 15,
            explored_count: sExplored.length,
            explored_list: sExplored.map((e) => e.industry_name),
        });
    }

    const totalStudents = studentRecords.length;
    const totalQuizzes = await db.collection('quiz_results').countDocuments({});
    const totalExplorations = await db.collection('explored_industries').countDocuments({});
    const allQuizzes = await db.collection('quiz_results').find({}, { projection: { score: 1 } }).toArray();
    const avgScore = allQuizzes.length
        ? Number((allQuizzes.reduce((sum, q) => sum + (q.score || 0), 0) / allQuizzes.length).toFixed(1))
        : 0.0;

    const sectorStats = [];
    for (const sec of VALID_INDUSTRIES) {
        const cnt = await db.collection('explored_industries').countDocuments({ industry_name: sec });
        const pct = totalStudents > 0 ? Number(((cnt / totalStudents) * 100).toFixed(1)) : 0;
        sectorStats.push({ name: sec, count: cnt, percentage: Math.min(pct, 100) });
    }

    const recentQuizDocs = await db.collection('quiz_results').find({}).sort({ created_at: -1 }).limit(10).toArray();
    const recentQuizzes = [];
    for (const rq of recentQuizDocs) {
        const oid = toObjectId(rq.user_id);
        const u = oid ? await db.collection('users').findOne({ _id: oid }) : null;
        const quizTotal = rq.total_questions || 15;
        const quizScore = rq.score || 0;
        recentQuizzes.push({
            user_name: u ? u.name : 'Student',
            user_email: u ? u.email : 'N/A',
            score: quizScore,
            total_questions: quizTotal,
            percentage: Number(((quizScore / quizTotal) * 100).toFixed(1)),
            created_at: formatDate(rq.created_at, true),
        });
    }

    return res.json({
        success: true,
        students: studentRecords,
        total_students: totalStudents,
        total_quizzes: totalQuizzes,
        total_explorations: totalExplorations,
        avg_score: avgScore,
        sector_stats: sectorStats,
        recent_quizzes: recentQuizzes,
    });
});

app.delete('/api/admin/users/:user_id', apiAdminRequired, async (req, res) => {
    const rawId = req.params.user_id;
    const oid = toObjectId(rawId);
    if (!oid) return res.status(400).json({ success: false, message: 'Invalid user ID provided.' });

    const db = getDb();
    const target = await db.collection('users').findOne({ _id: oid });
    if (!target) return res.status(404).json({ success: false, message: 'Student account was not found.' });
    if (target.is_admin) return res.status(403).json({ success: false, message: 'Cannot delete an administrator account.' });

    await db.collection('users').deleteOne({ _id: oid });
    await db.collection('quiz_results').deleteMany({ user_id: rawId });
    await db.collection('explored_industries').deleteMany({ user_id: rawId });
    return res.json({ success: true, message: `Student account '${target.name || 'User'}' removed.` });
});

// ==========================================
// Health Check
// ==========================================

app.get('/healthz', async (req, res) => {
    try {
        await getDb().command({ ping: 1 });
        res.status(200).json({ status: 'ok' });
    } catch (err) {
        res.status(503).json({ status: 'error', message: err.message });
    }
});

// ==========================================
// Authentication & Public Routes
// ==========================================

app.get('/', setEndpoint('index'), (req, res) => {
    if (req.session.user_id) {
        return res.redirect('/dashboard');
    }
    return res.render('home.html');
});

app.get('/login', setEndpoint('login'), (req, res) => {
    if (req.session.user_id) return res.redirect('/dashboard');
    return res.render('login.html');
});

app.post('/login', setEndpoint('login'), async (req, res) => {
    if (req.session.user_id) return res.redirect('/dashboard');

    const email = (req.body.email || '').trim().toLowerCase();
    const password = req.body.password || '';
    const remember = Boolean(req.body.remember);

    if (!email || !password) {
        pushFlash(req, 'Please provide both email and password.', 'danger');
        return res.render('login.html', { email });
    }

    try {
        const user = await getDb().collection('users').findOne({ email });
        if (user && (await bcrypt.compare(password, user.password))) {
            req.session.user_id = String(user._id);
            req.session.user_name = user.name;
            req.session.user_email = user.email;
            req.session.is_admin = Boolean(user.is_admin);
            if (remember) {
                req.session.cookie.maxAge = 30 * 24 * 60 * 60 * 1000;
            }
            pushFlash(req, `Welcome back, ${user.name}!`, 'success');
            return res.redirect(user.is_admin ? '/admin' : '/dashboard');
        }
        pushFlash(req, 'Invalid email or password. Please try again.', 'danger');
        return res.render('login.html', { email });
    } catch (err) {
        console.error('Login error:', err);
        pushFlash(req, 'Unable to log in right now.', 'danger');
        return res.render('login.html', { email });
    }
});

app.get('/signup', setEndpoint('signup'), (req, res) => {
    if (req.session.user_id) return res.redirect('/dashboard');
    return res.render('signup.html');
});

app.post('/signup', setEndpoint('signup'), async (req, res) => {
    if (req.session.user_id) return res.redirect('/dashboard');

    const name = (req.body.name || '').trim();
    const email = (req.body.email || '').trim().toLowerCase();
    const password = req.body.password || '';
    const confirmPassword = req.body.confirm_password || '';

    if (!name || !email || !password || !confirmPassword) {
        pushFlash(req, 'All fields are required.', 'danger');
        return res.render('signup.html', { name, email });
    }
    if (!/^[\w.-]+@[\w.-]+\.\w+$/.test(email)) {
        pushFlash(req, 'Please enter a valid email address.', 'danger');
        return res.render('signup.html', { name, email });
    }
    if (password.length < 6) {
        pushFlash(req, 'Password must be at least 6 characters long.', 'danger');
        return res.render('signup.html', { name, email });
    }
    if (password !== confirmPassword) {
        pushFlash(req, 'Passwords do not match.', 'danger');
        return res.render('signup.html', { name, email });
    }

    try {
        const users = getDb().collection('users');
        const existing = await users.findOne({ email });
        if (existing) {
            pushFlash(req, 'An account with this email already exists. Please log in.', 'warning');
            return res.redirect('/login');
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        await users.insertOne({
            name,
            email,
            password: hashedPassword,
            is_admin: false,
            created_at: new Date(),
        });

        pushFlash(req, 'Registration successful! You can now log in with your credentials.', 'success');
        return res.redirect('/login');
    } catch (err) {
        console.error('Signup error:', err);
        pushFlash(req, 'Registration failed. Please try again.', 'danger');
        return res.render('signup.html', { name, email });
    }
});

app.get('/logout', (req, res) => {
    req.session.destroy(() => {
        res.redirect('/login');
    });
});

app.post('/auth/google', (req, res) => {
    res.status(404).json({ success: false, message: 'Google sign-in is not configured.' });
});

// ==========================================
// Protected Student Routes
// ==========================================

app.get('/profile', setEndpoint('profile'), loginRequired, async (req, res) => {
    const email = (req.session.user_email || '').trim().toLowerCase();
    const user = email ? await getDb().collection('users').findOne({ email }) : null;
    if (!user) {
        req.session.destroy(() => res.redirect('/login'));
        return;
    }

    res.render('profile.html', {
        profile_user: {
            name: user.name || req.session.user_name || 'User',
            email: user.email || email,
            role: user.is_admin ? 'Administrator' : 'Student',
            auth_method: user.auth_provider || 'Email and password',
            joined_date: user.created_at ? formatDate(user.created_at, false) : 'Not available',
        },
    });
});

app.get('/dashboard', setEndpoint('dashboard'), loginRequired, async (req, res) => {
    const userId = String(req.session.user_id);
    const db = getDb();

    const exploredDocs = await db.collection('explored_industries').find({ user_id: userId }).toArray();
    const exploredIndustries = exploredDocs.map((d) => d.industry_name);

    const quizResults = await db
        .collection('quiz_results')
        .find({ user_id: userId })
        .sort({ created_at: -1 })
        .toArray();

    const totalQuizAttempts = quizResults.length;
    const latestQuiz = quizResults[0] || null;
    const highestScore = quizResults.length ? Math.max(...quizResults.map((r) => r.score)) : 0;
    const totalQuestions = latestQuiz ? latestQuiz.total_questions : 15;

    const industries = [
        {
            id: 'education',
            name: 'Education',
            icon: 'graduation-cap',
            description: 'AI-driven personalized learning, smart tutoring, predictive grading, and automated student feedback systems.',
            explored: exploredIndustries.includes('Education'),
        },
        {
            id: 'healthcare',
            name: 'Healthcare',
            icon: 'hospital',
            description: 'AI medical imaging, precision diagnostics, drug formulation, and real-time patient monitoring analytics.',
            explored: exploredIndustries.includes('Healthcare'),
        },
        {
            id: 'banking',
            name: 'Banking',
            icon: 'university',
            description: 'Real-time financial fraud detection, credit risk scoring, algorithmic underwriting, and 24/7 AI banking advisors.',
            explored: exploredIndustries.includes('Banking'),
        },
        {
            id: 'transportation',
            name: 'Transportation',
            icon: 'car',
            description: 'Autonomous driving fleets, predictive traffic lights, intelligent route dispatching, and predictive maintenance.',
            explored: exploredIndustries.includes('Transportation'),
        },
        {
            id: 'entertainment',
            name: 'Entertainment',
            icon: 'film',
            description: 'Personalized media recommendation algorithms, generative media, procedural game NPC logic, and audio mastering.',
            explored: exploredIndustries.includes('Entertainment'),
        },
        {
            id: 'software',
            name: 'Software Development',
            icon: 'code',
            description: 'Intelligent code generation, automated test suite synthesis, security vulnerability scanning, and semantic documentation.',
            explored: exploredIndustries.includes('Software Development'),
        },
    ];

    res.render('dashboard.html', {
        industries,
        total_explored: exploredIndustries.length,
        total_quiz_attempts: totalQuizAttempts,
        latest_quiz: latestQuiz,
        highest_score: highestScore,
        total_questions: totalQuestions,
        explored_industries: exploredIndustries,
    });
});

app.get('/explorer', setEndpoint('explorer'), loginRequired, async (req, res) => {
    const userId = String(req.session.user_id);
    const exploredDocs = await getDb().collection('explored_industries').find({ user_id: userId }).toArray();
    const exploredSet = exploredDocs.map((d) => d.industry_name);
    res.render('explorer.html', { explored_set: exploredSet });
});

app.get('/quiz', setEndpoint('quiz'), loginRequired, (req, res) => {
    res.render('quiz.html');
});

// ==========================================
// JSON API Endpoints
// ==========================================

app.post('/api/mark-explored', loginRequired, async (req, res) => {
    const industryName = ((req.body && req.body.industry_name) || '').trim();
    if (!VALID_INDUSTRIES.includes(industryName)) {
        return res.status(400).json({ success: false, message: 'Invalid industry name' });
    }

    const userId = String(req.session.user_id);
    const col = getDb().collection('explored_industries');
    try {
        await col.updateOne(
            { user_id: userId, industry_name: industryName },
            {
                $setOnInsert: {
                    user_id: userId,
                    industry_name: industryName,
                    explored_at: new Date(),
                },
            },
            { upsert: true }
        );
        const total = await col.countDocuments({ user_id: userId });
        return res.json({ success: true, total_explored: total, industry: industryName });
    } catch (err) {
        return res.status(500).json({ success: false, error: err.message });
    }
});

app.post('/api/save-quiz-result', loginRequired, async (req, res) => {
    const score = req.body ? req.body.score : undefined;
    const totalQuestions = req.body && req.body.total_questions !== undefined ? req.body.total_questions : 15;

    if (
        !Number.isInteger(score) ||
        score < 0 ||
        !Number.isInteger(totalQuestions) ||
        totalQuestions <= 0 ||
        score > totalQuestions
    ) {
        return res.status(400).json({ success: false, message: 'Invalid score' });
    }

    await getDb().collection('quiz_results').insertOne({
        user_id: String(req.session.user_id),
        score,
        total_questions: totalQuestions,
        created_at: new Date(),
    });

    return res.json({ success: true, message: 'Quiz score saved successfully' });
});

app.post('/api/ask-ai', async (req, res) => {
    const prompt = ((req.body && req.body.prompt) || '').trim();
    if (!prompt) {
        return res.status(400).json({ success: false, error: 'Please provide a question or topic.' });
    }
    if (prompt.length > 2000) {
        return res.status(400).json({ success: false, error: 'Please keep your question under 2,000 characters.' });
    }

    const apiKey = Config.GEMINI_API_KEY;
    const modelName = Config.GEMINI_MODEL || 'gemini-3.8-flash';

    const systemInstruction =
        "You are 'AIXPLORE Assistant', an engaging, pedagogical AI educator " +
        'designed for MCA (Master of Computer Applications) students. ' +
        'Your mission is to explain how Artificial Intelligence transforms everyday life and major industries: ' +
        'Education, Healthcare, Banking, Transportation, Entertainment, and Software Development. ' +
        'Always be concise, encouraging, and clear. Break down complex algorithms into simple intuitive analogies. ' +
        'When explaining concepts, clarify the difference between Traditional Software (rule-based), ' +
        'Automation (scripted repetitive workflows), and AI (data-driven learning & patterns). ' +
        'Emphasize Human-AI Collaboration and responsible AI ethics. ' +
        'Format your answer with clean Markdown, bullet points, and bold terms for easy reading.';

    if (!apiKey || apiKey === 'your_gemini_api_key_here') {
        const fallbackReply =
            '**[AIXPLORE Educational Response]**\n\n' +
            '*(Notice: GEMINI_API_KEY is not configured in `.env`. Displaying built-in interactive response.)*\n\n' +
            `**Regarding your question:** *"${prompt}"*\n\n` +
            'Here is how modern AI systems address this:\n\n' +
            '- **Traditional Software:** Follows static `if/else` conditions written strictly by software engineers. If an unseen situation occurs, it cannot adapt.\n' +
            '- **Automation:** Executes scheduled or triggered sequences (e.g., cron jobs, robotic process automation) to save repetitive human labor.\n' +
            '- **Artificial Intelligence:** Learns underlying features and weights from vast datasets. It detects nuances, predicts outcomes, and generates solutions.\n\n' +
            '**Human + AI Synergy:** The AI provides rapid pattern synthesis, while human professionals provide ethical oversight, contextual judgment, and final validation.\n\n' +
            '💡 *Tip: Configure your free Gemini API key in `.env` to unlock live dynamic generation!*';

        return res.json({
            success: true,
            reply: fallbackReply,
            model: 'Built-in Educational Engine (Configure GEMINI_API_KEY for live Gemini)',
        });
    }

    try {
        const { GoogleGenAI } = require('@google/genai');
        const ai = new GoogleGenAI({ apiKey });
        const response = await ai.models.generateContent({
            model: modelName,
            contents: prompt,
            config: {
                systemInstruction,
                temperature: 0.7,
            },
        });
        const replyText = (response && response.text) || 'No response generated by the model.';
        return res.json({ success: true, reply: replyText, model: modelName });
    } catch (err) {
        console.error('Gemini API request failed:', err);
        const friendlyError =
            '⚠️ **AIXPLORE Assistant Notice**\n\n' +
            'We encountered an issue communicating with the Gemini API service. ' +
            'The AI assistant is temporarily unavailable.\n\n' +
            '**Common solutions:**\n' +
            '1. Verify that your `GEMINI_API_KEY` in the `.env` file is valid.\n' +
            '2. Ensure you have an active internet connection.\n' +
            '3. Check your quota or model permissions in Google AI Studio.';
        return res.status(503).json({ success: false, error: friendlyError });
    }
});

// ==========================================
// Administrator Portal Routes
// ==========================================

app.get('/admin/login', setEndpoint('admin_login'), (req, res) => {
    if (req.session.is_admin) return res.redirect('/admin');
    return res.render('admin_login.html');
});

app.post('/admin/login', setEndpoint('admin_login'), async (req, res) => {
    if (req.session.is_admin) return res.redirect('/admin');

    const email = (req.body.email || '').trim().toLowerCase();
    const password = req.body.password || '';

    if (!email || !password) {
        pushFlash(req, 'Please enter administrator email and password.', 'danger');
        return res.render('admin_login.html', { email });
    }

    const user = await getDb().collection('users').findOne({ email });
    if (user && user.is_admin && (await bcrypt.compare(password, user.password))) {
        req.session.user_id = String(user._id);
        req.session.user_name = user.name;
        req.session.user_email = user.email;
        req.session.is_admin = true;
        pushFlash(req, `Logged in as Administrator: ${user.name}`, 'success');
        return res.redirect('/admin');
    }

    pushFlash(req, 'Invalid administrator credentials.', 'danger');
    return res.render('admin_login.html', { email });
});

app.get('/admin', setEndpoint('admin_dashboard'), adminRequired, async (req, res) => {
    const db = getDb();
    const students = await db
        .collection('users')
        .find({ is_admin: { $ne: true } })
        .sort({ created_at: -1 })
        .toArray();

    const studentRecords = [];
    for (const s of students) {
        const sId = String(s._id);
        const sQuizzes = await db
            .collection('quiz_results')
            .find({ user_id: sId })
            .sort({ created_at: -1 })
            .toArray();
        const sExplored = await db.collection('explored_industries').find({ user_id: sId }).toArray();

        const highestScore = sQuizzes.length ? Math.max(...sQuizzes.map((q) => q.score)) : null;
        const latestQuiz = sQuizzes[0] || null;

        studentRecords.push({
            id: sId,
            name: s.name || 'Unknown',
            email: s.email || '',
            created_at: formatDate(s.created_at, true),
            quiz_count: sQuizzes.length,
            highest_score: highestScore,
            latest_score: latestQuiz ? latestQuiz.score : null,
            total_questions: latestQuiz ? latestQuiz.total_questions : 15,
            explored_count: sExplored.length,
            explored_list: sExplored.map((e) => e.industry_name),
        });
    }

    const totalStudents = studentRecords.length;
    const totalQuizzes = await db.collection('quiz_results').countDocuments({});
    const totalExplorations = await db.collection('explored_industries').countDocuments({});

    const allQuizzes = await db
        .collection('quiz_results')
        .find({}, { projection: { score: 1, total_questions: 1 } })
        .toArray();
    const avgScore = allQuizzes.length
        ? Number((allQuizzes.reduce((sum, q) => sum + (q.score || 0), 0) / allQuizzes.length).toFixed(1))
        : 0.0;

    const sectorStats = [];
    for (const sec of VALID_INDUSTRIES) {
        const cnt = await db.collection('explored_industries').countDocuments({ industry_name: sec });
        const pct = totalStudents > 0 ? Number(((cnt / totalStudents) * 100).toFixed(1)) : 0;
        sectorStats.push({
            name: sec,
            count: cnt,
            percentage: Math.min(pct, 100),
        });
    }

    const recentQuizDocs = await db
        .collection('quiz_results')
        .find({})
        .sort({ created_at: -1 })
        .limit(10)
        .toArray();

    const recentQuizzes = [];
    for (const rq of recentQuizDocs) {
        const oid = toObjectId(rq.user_id);
        const u = oid ? await db.collection('users').findOne({ _id: oid }) : null;
        const quizTotal = rq.total_questions || 15;
        const quizScore = rq.score || 0;
        recentQuizzes.push({
            user_name: u ? u.name : 'Student',
            user_email: u ? u.email : 'N/A',
            score: quizScore,
            total_questions: quizTotal,
            percentage: Number(((quizScore / quizTotal) * 100).toFixed(1)),
            created_at: formatDate(rq.created_at, true),
        });
    }

    res.render('admin.html', {
        students: studentRecords,
        total_students: totalStudents,
        total_quizzes: totalQuizzes,
        total_explorations: totalExplorations,
        avg_score: avgScore,
        sector_stats: sectorStats,
        recent_quizzes: recentQuizzes,
    });
});

app.post('/admin/delete-user/:user_id', adminRequired, async (req, res) => {
    const rawId = req.params.user_id;
    const oid = toObjectId(rawId);
    if (!oid) {
        pushFlash(req, 'Invalid user ID provided.', 'danger');
        return res.redirect('/admin');
    }

    const db = getDb();
    const target = await db.collection('users').findOne({ _id: oid });
    if (!target) {
        pushFlash(req, 'Student account was not found.', 'warning');
        return res.redirect('/admin');
    }
    if (target.is_admin) {
        pushFlash(req, 'Cannot delete an administrator account.', 'danger');
        return res.redirect('/admin');
    }

    await db.collection('users').deleteOne({ _id: oid });
    await db.collection('quiz_results').deleteMany({ user_id: rawId });
    await db.collection('explored_industries').deleteMany({ user_id: rawId });

    pushFlash(req, `Student account '${target.name || 'User'}' and associated records have been removed.`, 'success');
    return res.redirect('/admin');
});

// Serve React SPA build if present (for production / Render)
app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/') || req.path === '/healthz') {
        return next();
    }
    const distIndex = path.join(DIST_DIR, 'index.html');
    if (fs.existsSync(distIndex)) {
        return res.sendFile(distIndex);
    }
    return next();
});

// Start server only when run directly
if (require.main === module) {
    initDb()
        .then(() => {
            app.listen(Config.PORT, '0.0.0.0', () => {
                console.log(`AIXPLORE Node.js server running on http://127.0.0.1:${Config.PORT}`);
            });
        })
        .catch((err) => {
            console.error('Failed to initialize MongoDB or start server:', err);
            process.exit(1);
        });
}

module.exports = { app };
