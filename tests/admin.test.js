const assert = require('node:assert/strict');
const { once } = require('node:events');
const crypto = require('node:crypto');
const express = require('express');
const test = require('node:test');
const path = require('node:path');

process.env.APP_URL = 'http://localhost';
process.env.APP_ALLOWED_ORIGINS = '';
process.env.GIFT_ENCRYPTION_KEY = crypto.randomBytes(32).toString('base64url');

function mockModule(filename, exports) {
    const resolved = require.resolve(filename);
    require.cache[resolved] = { id: resolved, filename: resolved, loaded: true, exports };
}

test('admin HTTP authorization, gift history, conflicts and report access', async t => {
    const Encryption = require('../server/services/encryption.service');
    const users = {
        1: { id: 1, role: 'admin', status: 'active' },
        2: { id: 2, role: 'user', status: 'active' },
        3: { id: 3, role: 'admin', status: 'blocked' }
    };
    const gift = {
        id: 7, version: 1, type: 'personal', moderation_status: 'approved', sender_id: 1, recipient_id: 2,
        is_anonymous: 1, opened: 1, title: Encryption.encrypt('Заголовок', 'title'),
        message: Encryption.encrypt('Личное пожелание', 'message')
    };
    const calls = [];
    const report = { id: 13, status: 'pending' };
    let failAudit = false;
    let duplicate = false;
    let savedRevision;
    let edit;
    function record(sql, values = []) {
        const compact = sql.replace(/\s+/g, ' ').trim();
        calls.push([compact, values]);
        if (compact.includes('INSERT INTO admin_audit_logs') && failAudit) throw new Error('Audit unavailable');
        if (compact.includes('INSERT INTO gift_reports') && duplicate) {
            throw Object.assign(new Error('Duplicate'), { code: 'ER_DUP_ENTRY' });
        }
        if (compact.startsWith('SELECT role, status FROM users')) return [[users[values[0]]]];
        if (compact.startsWith('UPDATE users SET status')) users[values[1]].status = values[0];
        if (compact.startsWith('SELECT status FROM gift_reports')) return [[report]];
        if (compact.startsWith('UPDATE gift_reports SET status')) report.status = values[0];
        if (compact.startsWith('UPDATE gifts SET title')) edit = values;
        if (compact.startsWith('UPDATE gifts SET moderation_status')) {
            gift.version++;
            gift.moderation_status = values[0];
            if (edit) [gift.title, gift.message] = edit;
            edit = null;
        }
        if (compact.startsWith('INSERT INTO gift_revisions')) savedRevision = values;
        if (compact.includes('FROM gifts g JOIN users') && compact.includes('g.title, g.message')) return [[gift]];
        if (compact.startsWith('SELECT version, title')) return [[{ ...gift }]];
        if (compact.startsWith('SELECT id FROM gifts')) return [[{ id: gift.id }]];
        if (compact.includes('SELECT COUNT(*) AS total')) return [[{ total: 1 }]];
        if (compact.includes('FROM gifts g JOIN users')) return [[{ id: 7, is_anonymous: 1 }]];
        if (compact.includes('INSERT INTO gift_reports')) return [{ insertId: 13 }];
        if (compact.startsWith('INSERT INTO gifts ')) return [{ insertId: 24 }];
        return [[]];
    }
    const pool = {
        execute: async (...args) => record(...args),
        getConnection: async () => ({
            execute: async (...args) => record(...args),
            beginTransaction: async () => calls.push(['begin']),
            rollback: async () => calls.push(['rollback']),
            commit: async () => calls.push(['commit']),
            release: () => {}
        })
    };
    for (const name of ['DB_HOST', 'DB_NAME', 'DB_USER', 'DB_PASSWORD']) process.env[name] = 'test';
    const mysql = require('mysql2/promise');
    const createPool = mysql.createPool;
    mysql.createPool = () => pool;
    require('../server/config/database');
    mysql.createPool = createPool;
    mockModule('../server/config/session', { sessionName: 'test', cookieOptions: {} });
    mockModule('../server/repositories/users.repository', {
        findById: async id => users[id],
        findDiscoverable: async () => [users[1]]
    });
    // Keep the real route, service, validation and middleware, with database I/O supplied in memory.
    const GiftsRepository = require('../server/repositories/gifts.repository');
    const findAccessible = GiftsRepository.findAccessible;
    GiftsRepository.findAccessible = async (id, userId) => id === 7 && userId === 2 ? gift : null;
    t.after(() => { GiftsRepository.findAccessible = findAccessible; });
    const { csrfProtection, createCsrfToken } = require('../server/middleware/csrf.middleware');
    const token = createCsrfToken();
    const app = express();
    app.use(express.json());
    app.use((req, res, next) => {
        req.session = { userId: Number(req.get('X-Test-User')), csrfToken: token, destroy: callback => callback() };
        next();
    });
    app.use('/api', csrfProtection);
    app.use('/api/admin', require('../server/routes/admin.routes'));
    app.use('/api/gifts', require('../server/routes/gifts.routes'));
    app.use(require('../server/middleware/error.middleware'));
    const server = app.listen(0, '127.0.0.1');
    await once(server, 'listening');
    t.after(() => new Promise(resolve => server.close(resolve)));
    const base = 'http://127.0.0.1:' + server.address().port + '/api';
    function request(url, user, method = 'GET', body, csrfToken = token) {
        return fetch(base + url, {
            method,
            headers: { 'X-Test-User': String(user), Origin: process.env.APP_URL, 'X-CSRF-Token': csrfToken,
                'Content-Type': 'application/json' },
            body: body === undefined ? undefined : JSON.stringify(body)
        });
    }

    assert.equal((await request('/admin/gifts', 0)).status, 401);
    assert.equal((await request('/admin/gifts', 2)).status, 403);
    assert.equal((await request('/admin/gifts', 3)).status, 401);
    const greeting = { style: 'cranberry', title: 'Заголовок', message: 'Поздравление' };
    for (const [type, recipientId] of [['public', null], ['personal', 1]]) {
        for (const anonymous of [true, false]) {
            const created = await request('/gifts', 2, 'POST', { ...greeting, type, recipientId, anonymous });
            assert.equal(created.status, 201);
            assert.equal((await created.json()).data.gift.moderationStatus, 'approved');
            const [, values] = calls.findLast(([sql]) => sql.startsWith('INSERT INTO gifts '));
            assert.equal(values.at(-1), 'approved');
        }
    }
    const listing = await request('/admin/gifts?q=%27%20OR%201%3D1', 1);
    assert.equal(listing.headers.get('cache-control'), 'no-store');
    assert.deepEqual((await listing.json()).data.pagination, { page: 1, limit: 25, total: 1, totalPages: 1 });
    assert(calls.some(([sql, args]) => sql.includes('LOCATE') && args.includes("' OR 1=1")));
    assert(calls.every(([sql]) => !sql.includes("' OR 1=1")));
    assert(calls.every(([sql]) => !sql.includes('g.title, g.message')));
    assert.equal((await request('/admin/gifts?sort=invalid', 1)).status, 400);
    assert.equal((await request('/admin/users/1/status', 1, 'PATCH', { status: 'blocked', reason: 'Test' })).status, 403);
    assert.equal((await request('/admin/users/2/status', 1, 'PATCH', { status: 'blocked', reason: 'Test' })).status, 200);
    assert.equal((await request('/gifts/7/report', 2, 'POST', { reason: 'Test' })).status, 401);
    assert.equal((await request('/admin/users/2/status', 1, 'PATCH', { status: 'active', reason: 'Test' })).status, 200);

    const detail = await request('/admin/gifts/7', 1);
    assert.equal((await detail.json()).data.gift.message, 'Личное пожелание');
    assert(calls.some(([sql]) => sql.includes('INSERT INTO admin_audit_logs')));
    assert(!calls.some(([sql]) => sql.includes('INSERT INTO gift_reads')));
    failAudit = true;
    const rejected = await request('/admin/gifts/7', 1);
    assert.equal(rejected.status, 500);
    assert(!((await rejected.text()).includes('Личное пожелание')));
    failAudit = false;

    const change = { version: 1, title: 'Исправлено', message: 'Обновлённый текст', reason: 'Нарушение правил' };
    assert.equal((await request('/admin/gifts/7', 1, 'PATCH', change, 'bad')).status, 403);
    assert.equal((await request('/admin/gifts/7', 1, 'PATCH', change)).status, 200);
    assert.equal(Encryption.decrypt(savedRevision[3], 'message'), 'Личное пожелание');
    assert.equal(Encryption.decrypt(gift.message, 'message'), 'Обновлённый текст');
    assert.equal((await request('/admin/gifts/7', 1, 'PATCH', change)).status, 409);
    assert.equal((await request('/admin/gifts/7', 1, 'PATCH', { version: 2, moderationStatus: 'hidden', reason: 'Test' })).status, 200);
    assert.equal((await request('/admin/gifts/7', 1, 'PATCH', { version: 3, moderationStatus: 'approved', reason: 'Test' })).status, 200);
    assert(calls.some(([sql, args]) => sql.includes('INSERT INTO admin_audit_logs') && args[1] === 'restore'));
    assert(calls.some(([sql]) => sql === 'rollback'));
    assert(calls.some(([sql]) => sql === 'commit'));

    const serialize = require('../server/services/gifts.service').serializeGift;
    assert.equal(serialize(gift, 2).senderId, null);
    assert.equal((await request('/gifts/7/report', 1, 'POST', { reason: 'Причина' })).status, 404);
    assert.equal((await request('/gifts/7/report', 2, 'POST', { reason: 'Причина' })).status, 201);
    duplicate = true;
    assert.equal((await request('/gifts/7/report', 2, 'POST', { reason: 'Причина' })).status, 409);
    assert.equal((await request('/admin/reports/13', 1, 'PATCH', { status: 'reviewed', reason: 'Test' })).status, 200);
    assert.equal((await request('/admin/reports/13', 1, 'PATCH', { status: 'dismissed', reason: 'Test' })).status, 409);
});

test('protected HTML is outside the public directory', () => {
    const fs = require('node:fs');
    assert(!fs.existsSync(path.join('public', 'admin.html')));
    assert(fs.existsSync(path.join('server', 'views', 'admin.html')));
});
