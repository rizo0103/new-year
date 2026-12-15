const db = require('../repositories/admin.repository');
const { transaction } = require('../config/database');
const Encryption = require('./encryption.service');
const AppError = require('../utils/app-error');
const { validateId } = require('../validators/gifts.validator');
const { filters, choice, giftEdit, statusChange } = require('../validators/admin.validator');
const { GIFT_SEND_LIMIT } = require('../config/gift-policy');
const { version } = require('../../package.json');

const moderation = ['pending', 'approved', 'hidden'];
const actions = ['view', 'edit', 'approve', 'hide', 'restore', 'block', 'unblock', 'review', 'dismiss'];

function found(record) {
    if (!record) throw new AppError('Запись не найдена.', 404, 'NOT_FOUND');
    return record;
}

function conflict(message) {
    throw new AppError(message, 409, 'CONFLICT');
}

function list(result, name) {
    return { [name]: result.records, pagination: result.pagination };
}

function decrypt(record) {
    return { ...record, title: Encryption.decrypt(record.title, 'title'), message: Encryption.decrypt(record.message, 'message') };
}

class AdminService {
    static async stats() {
        const [counts, events] = await Promise.all([db.counts(), db.recentEvents()]);
        return { counts, events };
    }

    static async activity(query) {
        const period = choice(query.period, ['7', '30', 'all']) || '7';
        const day = 86400000;
        const today = Math.floor((Date.now() + 18000000) / day) * day;
        const since = period === 'all' ? null : today - (Number(period) - 1) * day;
        const rows = await db.activity(since === null ? null : (since - 18000000) / 1000);
        const dayKey = value => new Date(value).toISOString().slice(0, 10);
        const indexed = new Map(rows.map(row => [row.day, row]));
        const first = since ?? (rows.length ? Date.parse(rows[0].day) : today);
        const activity = [];
        for (let timestamp = first; timestamp <= today; timestamp += day) {
            const date = dayKey(timestamp);
            const row = indexed.get(date);
            activity.push({ day: date, users: Number(row?.users || 0), gifts: Number(row?.gifts || 0) });
        }
        return { activity, period };
    }

    static async getUsers(query) {
        return list(await db.users(filters(query, {
            status: ['active', 'blocked'], role: ['user', 'admin'],
            discoverable: ['0', '1'], sort: ['newest', 'name', 'id', 'sent']
        })), 'users');
    }

    static async getUser(value) {
        const id = validateId(value);
        const [user, audit] = await Promise.all([
            db.user(id), db.audit({ page: 1, limit: 5, targetType: 'user', targetId: id })
        ]);
        return { user: found(user), audit: audit.records };
    }

    static async updateUser(value, adminId, body) {
        const id = validateId(value);
        const { status, reason } = statusChange(body, ['active', 'blocked']);
        return transaction(async connection => {
            const user = found(await db.one('SELECT role, status FROM users WHERE id = ? FOR UPDATE', [id], connection));
            if (id === adminId || user.role !== 'user') {
                throw new AppError('Статус администратора недоступен для изменения.', 403, 'ACCESS_DENIED');
            }
            if (user.status === status) conflict('Статус уже изменён. Обнови запись.');
            await db.rows('UPDATE users SET status = ? WHERE id = ?', [status, id], connection);
            await db.writeAudit(connection, adminId, status === 'blocked' ? 'block' : 'unblock', 'user', id, reason);
            return { user: { id, status } };
        });
    }

    static async getGifts(query) {
        const result = list(await db.gifts(filters(query, {
            type: ['personal', 'public'], anonymous: ['0', '1'], edited: ['0', '1'],
            moderationStatus: moderation, opened: ['0', '1'], sort: ['newest', 'oldest']
        }, ['senderId', 'recipientId', 'userId'])), 'gifts');
        return { ...result, page: result.pagination.page };
    }

    static async getGift(value, adminId) {
        const id = validateId(value);
        const gift = decrypt(found(await db.gift(id)));
        await db.writeAudit(undefined, adminId, 'view', 'gift', id);
        return { gift };
    }

    static async revisions(value, adminId) {
        const id = validateId(value);
        found(await db.one('SELECT id FROM gifts WHERE id = ?', [id]));
        const revisions = await db.rows(`SELECT version, moderation_status, admin_id, reason, created_at
            FROM gift_revisions WHERE gift_id = ? AND created_at >= CURRENT_TIMESTAMP - INTERVAL 180 DAY
            ORDER BY version DESC`, [id]);
        await db.writeAudit(undefined, adminId, 'view', 'gift', id);
        return { revisions };
    }

    static async revision(value, revisionVersion, adminId) {
        const id = validateId(value);
        const version = validateId(revisionVersion);
        const revision = decrypt(found(await db.one(`SELECT version, title, message, moderation_status, admin_id, reason, created_at
            FROM gift_revisions WHERE gift_id = ? AND version = ?
                AND created_at >= CURRENT_TIMESTAMP - INTERVAL 180 DAY`, [id, version])));
        await db.writeAudit(undefined, adminId, 'view', 'gift', id);
        return { revision };
    }

    static async updateGift(value, adminId, body) {
        const id = validateId(value);
        const edit = giftEdit(body);
        return transaction(async connection => {
            const gift = found(await db.one(`SELECT version, title, message, moderation_status
                FROM gifts WHERE id = ? FOR UPDATE`, [id], connection));
            if (gift.version !== edit.version) conflict('Запись уже изменена. Открой её заново.');
            const status = edit.status || gift.moderation_status;
            const changedStatus = status !== gift.moderation_status;
            if (changedStatus && status === 'pending') {
                throw new AppError('Этот переход статуса недоступен.', 400, 'INVALID_TRANSITION');
            }
            const current = decrypt(gift);
            const changedText = edit.text && (current.title !== edit.text.title || current.message !== edit.text.message);
            if (!changedText && !changedStatus) conflict('Нет изменений.');
            await db.rows(`INSERT INTO gift_revisions (gift_id, version, title, message, moderation_status, admin_id, reason)
                VALUES (?, ?, ?, ?, ?, ?, ?)`,
                [id, gift.version, gift.title, gift.message, gift.moderation_status, adminId, edit.reason], connection);
            if (changedText) {
                await db.rows(`UPDATE gifts SET title = ?, message = ?, edited_by = ?, edited_at = CURRENT_TIMESTAMP
                    WHERE id = ?`, [Encryption.encrypt(edit.text.title, 'title'), Encryption.encrypt(edit.text.message, 'message'), adminId, id], connection);
                await db.writeAudit(connection, adminId, 'edit', 'gift', id, edit.reason);
            }
            await db.rows(`UPDATE gifts SET moderation_status = ?, version = version + 1, updated_at = CURRENT_TIMESTAMP
                WHERE id = ?`, [status, id], connection);
            if (changedStatus) {
                const action = status === 'hidden' ? 'hide' : gift.moderation_status === 'hidden' ? 'restore' : 'approve';
                await db.writeAudit(connection, adminId, action, 'gift', id, edit.reason);
            }
            return { gift: { id, version: gift.version + 1 } };
        });
    }

    static async getReports(query) {
        return list(await db.reports(filters(query, { status: ['pending', 'reviewed', 'dismissed'] })), 'reports');
    }

    static async getReport(value) {
        return { report: found(await db.report(validateId(value))) };
    }

    static async updateReport(value, adminId, body) {
        const id = validateId(value);
        const { status, reason } = statusChange(body, ['reviewed', 'dismissed']);
        return transaction(async connection => {
            const report = found(await db.one('SELECT status FROM gift_reports WHERE id = ? FOR UPDATE', [id], connection));
            if (report.status !== 'pending') conflict('Жалоба уже обработана.');
            await db.rows('UPDATE gift_reports SET status = ?, reviewed_at = CURRENT_TIMESTAMP WHERE id = ?', [status, id], connection);
            await db.writeAudit(connection, adminId, status === 'reviewed' ? 'review' : 'dismiss', 'report', id, reason);
            return { report: { id, status } };
        });
    }

    static async getAudit(query) {
        return list(await db.audit(filters(query, { action: actions, targetType: ['gift', 'user', 'report'] },
            ['adminId', 'targetId'])), 'events');
    }

    static async settings() {
        const database = await db.one('SELECT 1 AS available').then(() => true, () => false);
        return {
            name: process.env.APP_NAME || 'New Year 2027', version,
            environment: process.env.NODE_ENV === 'production' ? 'production' : 'development',
            database, encryption: true, algorithm: 'AES-256-GCM',
            giftSendLimit: GIFT_SEND_LIMIT,
            moderation: 'Анонимные публичные поздравления публикуются сразу. Публичные поздравления с указанным автором проходят проверку.',
            timezone: 'Asia/Dushanbe', revisionsRetentionDays: 180
        };
    }
}

module.exports = AdminService;
