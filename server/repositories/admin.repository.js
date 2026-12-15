const { pool } = require('../config/database');

const usersFrom = 'FROM users u';
const userColumns = `u.id, u.name, u.username, u.avatar, u.role, u.status, u.discoverable, u.created_at,
    (SELECT COUNT(*) FROM gifts WHERE sender_id = u.id) AS sent,
    (SELECT COUNT(*) FROM gifts WHERE recipient_id = u.id AND type = 'personal') AS received`;
const giftFrom = 'FROM gifts g JOIN users s ON s.id = g.sender_id LEFT JOIN users r ON r.id = g.recipient_id';
const giftOpened = 'EXISTS (SELECT 1 FROM gift_reads gr WHERE gr.gift_id = g.id AND gr.user_id = g.recipient_id)';
const giftColumns = `g.id, g.sender_id, g.recipient_id, g.type, g.style, g.is_anonymous,
    g.moderation_status, g.created_at, g.version, g.edited_at, g.edited_by, g.updated_at,
    s.name AS sender_name, s.username AS sender_username, r.name AS recipient_name,
    CASE WHEN g.type = 'personal' THEN ${giftOpened} END AS opened`;
const reportFrom = 'FROM gift_reports p JOIN users u ON u.id = p.reporter_id';
const reportColumns = 'p.id, p.gift_id, p.reporter_id, p.reason, p.status, p.created_at, p.reviewed_at, u.name AS reporter_name';
const auditFrom = `FROM (
    SELECT id, admin_id, action, target_type, target_id, reason, created_at, 'admin' AS source FROM admin_audit_logs
    UNION ALL
    SELECT id, admin_id, action, 'gift', gift_id, reason, created_at, 'gift' FROM gift_audit_logs
) a LEFT JOIN users u ON u.id = a.admin_id`;

async function rows(sql, values = [], executor = pool) {
    const [result] = await executor.execute(sql, values);
    return result;
}

async function one(sql, values, executor) {
    return (await rows(sql, values, executor))[0];
}

function conditions() {
    const clauses = [];
    const values = [];
    return {
        add(sql, ...params) {
            clauses.push(sql);
            values.push(...params);
        },
        equal(column, value) {
            if (value !== undefined) this.add(`${column} = ?`, value);
        },
        dates(column, { from, to }) {
            if (from) this.add(`${column} >= FROM_UNIXTIME(?)`, Date.parse(from + 'T00:00:00+05:00') / 1000);
            if (to) this.add(`${column} < FROM_UNIXTIME(?)`, Date.parse(to + 'T00:00:00+05:00') / 1000 + 86400);
        },
        get sql() { return clauses.length ? 'WHERE ' + clauses.join(' AND ') : ''; },
        values
    };
}

async function paginate(columns, from, where, order, { page, limit }) {
    const [count, records] = await Promise.all([
        one(`SELECT COUNT(*) AS total ${from} ${where.sql}`, where.values),
        rows(`SELECT ${columns} ${from} ${where.sql} ORDER BY ${order} LIMIT ? OFFSET ?`,
            [...where.values, limit, (page - 1) * limit])
    ]);
    const total = Number(count.total);
    return { records, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } };
}

function users(filter) {
    const where = conditions();
    where.equal('u.status', filter.status);
    where.equal('u.role', filter.role);
    where.equal('u.discoverable', filter.discoverable);
    if (filter.q) {
        where.add('(u.id = ? OR LOCATE(?, u.name) > 0 OR LOCATE(?, u.username) > 0)',
            numericSearch(filter.q), filter.q, filter.q);
    }
    const order = { name: 'u.name ASC, u.id ASC', id: 'u.id DESC', sent: 'sent DESC, u.id DESC' };
    return paginate(userColumns, usersFrom, where, order[filter.sort] || 'u.created_at DESC, u.id DESC', filter);
}

function numericSearch(value) {
    return /^\d{1,10}$/.test(value) && Number(value) <= 4294967295 ? Number(value) : 0;
}

function gifts(filter) {
    const where = conditions();
    where.equal('g.type', filter.type);
    where.equal('g.is_anonymous', filter.anonymous);
    where.equal('g.moderation_status', filter.moderationStatus);
    where.equal('g.sender_id', filter.senderId);
    where.equal('g.recipient_id', filter.recipientId);
    if (filter.edited !== undefined) where.add(filter.edited === '1' ? 'g.edited_at IS NOT NULL' : 'g.edited_at IS NULL');
    if (filter.opened !== undefined) where.add(`g.type = 'personal' AND ${giftOpened} = ?`, filter.opened);
    where.dates('g.created_at', filter);
    if (filter.userId) where.add('(g.sender_id = ? OR g.recipient_id = ?)', filter.userId, filter.userId);
    if (filter.q) {
        const id = numericSearch(filter.q);
        where.add('(g.id = ? OR g.sender_id = ? OR g.recipient_id = ? OR LOCATE(?, s.name) > 0 OR LOCATE(?, s.username) > 0 OR LOCATE(?, r.name) > 0)',
            id, id, id, filter.q, filter.q, filter.q);
    }
    const order = filter.sort === 'oldest' ? 'g.created_at ASC, g.id ASC' : 'g.created_at DESC, g.id DESC';
    return paginate(giftColumns, giftFrom, where, order, filter);
}

function reports(filter) {
    const where = conditions();
    where.equal('p.status', filter.status);
    return paginate(reportColumns, reportFrom, where, 'p.created_at DESC, p.id DESC', filter);
}

function audit(filter) {
    const where = conditions();
    where.equal('a.admin_id', filter.adminId);
    where.equal('a.target_id', filter.targetId);
    where.equal('a.action', filter.action);
    where.equal('a.target_type', filter.targetType);
    where.dates('a.created_at', filter);
    return paginate('a.*, u.name AS admin_name', auditFrom, where, 'a.created_at DESC, a.source DESC, a.id DESC', filter);
}

function writeAudit(executor, adminId, action, targetType, targetId, reason = null) {
    return rows('INSERT INTO admin_audit_logs (admin_id, action, target_type, target_id, reason) VALUES (?, ?, ?, ?, ?)',
        [adminId, action, targetType, targetId, reason], executor);
}

const dashboardCounts = `SELECT
    (SELECT COUNT(*) FROM users) AS users,
    (SELECT COUNT(*) FROM users WHERE status = 'active') AS activeUsers,
    (SELECT COUNT(*) FROM gifts) AS gifts,
    (SELECT COUNT(*) FROM gifts WHERE type = 'personal') AS personal,
    (SELECT COUNT(*) FROM gifts WHERE type = 'public') AS publicGifts,
    (SELECT COUNT(*) FROM gifts WHERE is_anonymous = 1) AS anonymous,
    (SELECT COUNT(DISTINCT gift_id) FROM gift_reads) AS opened,
    (SELECT COUNT(*) FROM gifts WHERE moderation_status = 'pending') AS pending,
    (SELECT COUNT(*) FROM gifts WHERE moderation_status = 'hidden') AS hidden,
    (SELECT COUNT(*) FROM gift_reports WHERE status = 'pending') AS reports`;

function recentEvents() {
    return rows(`SELECT event_type, target_id, created_at FROM (
        (SELECT 'registration' AS event_type, id AS target_id, created_at FROM users ORDER BY created_at DESC, id DESC LIMIT 10)
        UNION ALL
        (SELECT 'gift', id, created_at FROM gifts ORDER BY created_at DESC, id DESC LIMIT 10)
        UNION ALL
        (SELECT 'report', id, created_at FROM gift_reports ORDER BY created_at DESC, id DESC LIMIT 10)
        UNION ALL
        (SELECT action, target_id, created_at FROM admin_audit_logs WHERE action IN ('approve', 'hide', 'restore') ORDER BY created_at DESC, id DESC LIMIT 10)
        UNION ALL
        (SELECT action, gift_id, created_at FROM gift_audit_logs WHERE action IN ('approve', 'hide', 'restore') ORDER BY created_at DESC, id DESC LIMIT 10)
    ) events ORDER BY created_at DESC, target_id DESC LIMIT 10`);
}

function activity(since) {
    const day = "DATE_FORMAT(DATE_ADD('1970-01-01 00:00:00', INTERVAL (UNIX_TIMESTAMP(created_at) + 18000) SECOND), '%Y-%m-%d')";
    const where = since === null ? '' : 'WHERE created_at >= FROM_UNIXTIME(?)';
    const values = since === null ? [] : [since, since];
    return rows(`SELECT day, SUM(users) AS users, SUM(gifts) AS gifts FROM (
        SELECT ${day} AS day, COUNT(*) AS users, 0 AS gifts FROM users ${where} GROUP BY day
        UNION ALL
        SELECT ${day} AS day, 0, COUNT(*) FROM gifts ${where} GROUP BY day
    ) activity GROUP BY day ORDER BY day`, values);
}

module.exports = {
    rows, one, users, gifts, reports, audit, writeAudit, recentEvents, activity,
    counts: () => one(dashboardCounts),
    user: id => one(`SELECT ${userColumns} ${usersFrom} WHERE u.id = ?`, [id]),
    gift: id => one(`SELECT ${giftColumns}, g.title, g.message ${giftFrom} WHERE g.id = ?`, [id]),
    report: id => one(`SELECT ${reportColumns} ${reportFrom} WHERE p.id = ?`, [id])
};
