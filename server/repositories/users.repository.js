
const { pool } = require('../config/database');

class UsersRepository {
    static async findByUsername(username) {
        const [rows] = await pool.execute(
            `
                SELECT
                    id,
                    name,
                    username,
                    password_hash,
                    avatar,
                    role,
                    status,
                    discoverable,
                    created_at
                FROM users
                WHERE username = ?
                LIMIT 1
            `,
            [username]
        );

        return rows[0] || null;
    }

    static async findById(id) {
        const [rows] = await pool.execute(
            `
                SELECT
                    id,
                    name,
                    username,
                    avatar,
                    role,
                    status,
                    discoverable,
                    created_at
                FROM users
                WHERE id = ?
                LIMIT 1
            `,
            [id]
        );

        return rows[0] || null;
    }

    static async create({
        name,
        username,
        passwordHash,
        discoverable
    }) {
        const [result] = await pool.execute(
            `
                INSERT INTO users (
                    name,
                    username,
                    password_hash,
                    discoverable
                )
                VALUES (?, ?, ?, ?)
            `,
            [
                name,
                username,
                passwordHash,
                discoverable ? 1 : 0
            ]
        );

        return this.findById(result.insertId);
    }

    static async findDiscoverable(currentUserId) {
        const [rows] = await pool.execute(
            `
                SELECT
                    u.id,
                    u.name,
                    u.username,
                    u.avatar,
                    u.created_at
                FROM users u
                WHERE u.status = 'active'
                    AND u.discoverable = 1
                    AND u.id <> ?
                    AND NOT EXISTS (
                        SELECT 1
                        FROM user_blocks b
                        WHERE
                            (
                                b.blocker_id = ?
                                AND b.blocked_id = u.id
                            )
                            OR
                            (
                                b.blocker_id = u.id
                                AND b.blocked_id = ?
                            )
                    )
                ORDER BY u.name ASC, u.id ASC
            `,
            [
                currentUserId,
                currentUserId,
                currentUserId
            ]
        );

        return rows;
    }

    static async updateProfile(
        userId,
        { name, discoverable }
    ) {
        await pool.execute(
            `
                UPDATE users
                SET
                    name = ?,
                    discoverable = ?
                WHERE id = ?
                    AND status = 'active'
            `,
            [
                name,
                discoverable ? 1 : 0,
                userId
            ]
        );

        return this.findById(userId);
    }

    static async getStats(userId) {
        const [rows] = await pool.execute(
            `
                SELECT
                    (
                        SELECT COUNT(*)
                        FROM gifts
                        WHERE recipient_id = ?
                            AND type = 'personal'
                            AND moderation_status = 'approved'
                    ) AS received,

                    (
                        SELECT COUNT(*)
                        FROM gifts
                        WHERE sender_id = ?
                    ) AS sent,

                    (
                        SELECT COUNT(*)
                        FROM gifts g
                        WHERE g.recipient_id = ?
                            AND g.type = 'personal'
                            AND g.moderation_status = 'approved'
                            AND NOT EXISTS (
                                SELECT 1
                                FROM gift_reads r
                                WHERE r.gift_id = g.id
                                    AND r.user_id = ?
                            )
                    ) AS unopened
            `,
            [
                userId,
                userId,
                userId,
                userId
            ]
        );

        return {
            received: Number(rows[0].received),
            sent: Number(rows[0].sent),
            unopened: Number(rows[0].unopened)
        };
    }
}

module.exports = UsersRepository;
