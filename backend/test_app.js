const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');

process.env.GEMINI_API_KEY = '';
process.env.ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin123';

const { app } = require('./server');
const { initDb, closeDb, getDb } = require('../database/database');

let server;
let baseUrl;
let dbAvailable = false;

async function request(path, { method = 'GET', body = null, headers = {}, cookie = '' } = {}) {
    const url = new URL(path, baseUrl);
    const reqHeaders = { ...headers };
    if (cookie) reqHeaders.Cookie = cookie;

    let payload = null;
    if (body !== null) {
        if (typeof body === 'string') {
            payload = body;
        } else if (reqHeaders['Content-Type'] === 'application/x-www-form-urlencoded') {
            payload = new URLSearchParams(body).toString();
        } else {
            reqHeaders['Content-Type'] = 'application/json';
            payload = JSON.stringify(body);
        }
        reqHeaders['Content-Length'] = Buffer.byteLength(payload);
    }

    return new Promise((resolve, reject) => {
        const req = http.request(url, { method, headers: reqHeaders }, (res) => {
            const chunks = [];
            res.on('data', (c) => chunks.push(c));
            res.on('end', () => {
                const text = Buffer.concat(chunks).toString('utf8');
                const setCookie = res.headers['set-cookie'];
                const nextCookie = setCookie
                    ? setCookie.map((c) => c.split(';')[0]).join('; ')
                    : cookie;
                resolve({
                    status: res.statusCode,
                    headers: res.headers,
                    text,
                    cookie: nextCookie,
                    json() {
                        return JSON.parse(text);
                    },
                });
            });
        });
        req.on('error', reject);
        if (payload) req.write(payload);
        req.end();
    });
}

describe('AIXPLORE Node.js + MongoDB Backend', () => {
    before(async () => {
        try {
            await initDb();
            dbAvailable = true;
        } catch (err) {
            console.warn('MongoDB not reachable locally; DB-dependent tests will be skipped:', err.message);
        }

        await new Promise((resolve) => {
            server = app.listen(0, '127.0.0.1', () => {
                const { port } = server.address();
                baseUrl = `http://127.0.0.1:${port}`;
                resolve();
            });
        });
    });

    after(async () => {
        if (server) await new Promise((resolve) => server.close(resolve));
        if (dbAvailable) await closeDb();
    });

    it('renders public home, login, signup, and admin_login pages', async () => {
        for (const route of ['/', '/login', '/signup', '/admin/login']) {
            const res = await request(route);
            assert.equal(res.status, 200, `${route} should return 200`);
        }
    });

    it('keeps /auth/google disabled (404)', async () => {
        const res = await request('/auth/google', {
            method: 'POST',
            body: { name: 'Forged', email: 'admin@example.com' },
        });
        assert.equal(res.status, 404);
    });

    it('redirects unauthenticated requests on protected routes', async () => {
        for (const route of ['/dashboard', '/explorer', '/quiz', '/profile']) {
            const res = await request(route);
            assert.equal(res.status, 302);
            assert.ok(res.headers.location.includes('/login'));
        }
        const adminRes = await request('/admin');
        assert.equal(adminRes.status, 302);
        assert.ok(adminRes.headers.location.includes('/admin/login'));
    });

    it('serves /api/ask-ai fallback when GEMINI_API_KEY is unset', async () => {
        const bad = await request('/api/ask-ai', { method: 'POST', body: { prompt: '' } });
        assert.equal(bad.status, 400);

        const ok = await request('/api/ask-ai', {
            method: 'POST',
            body: { prompt: 'Explain one AI application in Education.' },
        });
        assert.equal(ok.status, 200);
        const data = ok.json();
        assert.equal(data.success, true);
        assert.ok(data.reply.length > 50);
    });

    it('runs full MongoDB auth, dashboard, explorer, quiz, and admin flow when MongoDB is running', async (t) => {
        if (!dbAvailable) {
            t.skip('Local MongoDB server not running on MONGODB_URI');
            return;
        }

        const db = getDb();
        const testEmail = 'node_test_student@example.com';
        await db.collection('users').deleteMany({ email: testEmail });

        // Signup
        const signupRes = await request('/signup', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: {
                name: 'Node Test Student',
                email: testEmail,
                password: 'password123',
                confirm_password: 'password123',
            },
        });
        assert.equal(signupRes.status, 302);
        assert.ok(signupRes.headers.location.includes('/login'));

        // Login
        const loginRes = await request('/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: { email: testEmail, password: 'password123' },
        });
        assert.equal(loginRes.status, 302);
        assert.ok(loginRes.headers.location.includes('/dashboard'));
        const studentCookie = loginRes.cookie;

        // Protected pages
        for (const route of ['/dashboard', '/explorer', '/quiz', '/profile']) {
            const pageRes = await request(route, { cookie: studentCookie });
            assert.equal(pageRes.status, 200, `${route} should render 200 when logged in`);
        }

        // Mark explored
        const expRes = await request('/api/mark-explored', {
            method: 'POST',
            cookie: studentCookie,
            body: { industry_name: 'Education' },
        });
        assert.equal(expRes.status, 200);
        assert.equal(expRes.json().success, true);

        // Save quiz result
        const quizRes = await request('/api/save-quiz-result', {
            method: 'POST',
            cookie: studentCookie,
            body: { score: 14, total_questions: 15 },
        });
        assert.equal(quizRes.status, 200);
        assert.equal(quizRes.json().success, true);

        // Admin login & delete test student
        const adminEmail = process.env.ADMIN_EMAIL || 'team2mcaaids@gmail.com';
        const adminPass = process.env.ADMIN_PASSWORD || 'admin123';
        const adminLogin = await request('/admin/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: { email: adminEmail, password: adminPass },
        });
        assert.equal(adminLogin.status, 302);
        assert.ok(adminLogin.headers.location.includes('/admin'));

        const adminDash = await request('/admin', { cookie: adminLogin.cookie });
        assert.equal(adminDash.status, 200);
        assert.ok(adminDash.text.includes('Administrator Command Center'));

        const studentDoc = await db.collection('users').findOne({ email: testEmail });
        assert.ok(studentDoc);
        const delRes = await request(`/admin/delete-user/${studentDoc._id}`, {
            method: 'POST',
            cookie: adminLogin.cookie,
        });
        assert.equal(delRes.status, 302);
        const afterDel = await db.collection('users').findOne({ email: testEmail });
        assert.equal(afterDel, null);
    });
});
