
const { pool } = require('../config/database');

const SELECT_FIELDS = `
    SELECT
        g.*,
        s.name AS sender_name,
        s.username AS sender_username,
        r.name AS recipient_name,

        EXISTS (
            SELECT 1
            FROM gift_reads gr
            WHERE gr.gift_id = g.id
                AND gr.user_id = ?
        ) AS opened

    FROM gifts g

    JOIN users s ON s.id = g.sender_id

    LEFT JOIN users r ON r.id = g.recipient_id
`;

const NO_BLOCK = `
    AND NOT EXISTS (
        SELECT 1
        FROM user_blocks b
        WHERE (
            b.blocker_id = ?
            AND b.blocked_id = g.sender_id
        ) OR (
            b.blocker_id = g.sender_id
            AND b.blocked_id = ?
        )
    )
`;

class GiftsRepository {
    static async create(senderId, gift) {
        const [result] = await pool.execute(
            `
                INSERT INTO gifts (
                    sender_id,
                    recipient_id,
                    type,
                    style,
                    title,
                    message,
                    is_anonymous,
                    moderation_status
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            `,
            [
                senderId,
                gift.recipientId,
                gift.type,
                gift.style,
                gift.title,
                gift.message,
                gift.anonymous ? 1 : 0,
                gift.type === 'public'
                    ? 'pending'
                    : 'approved'
            ]
        );

        return result.insertId;
    }

    static async getReceived(userId) {
        const [rows] = await pool.execute(
            `
                ${SELECT_FIELDS}

                WHERE g.recipient_id = ?
                    AND g.type = 'personal'
                    AND g.moderation_status = 'approved'

                ${NO_BLOCK}

                ORDER BY g.created_at DESC, g.id DESC
            `,
            [userId, userId, userId, userId]
        );

        return rows;
    }

    static async getSent(userId) {
        const [rows] = await pool.execute(
            `
                ${SELECT_FIELDS}

                WHERE g.sender_id = ?

                ORDER BY g.created_at DESC, g.id DESC
            `,
            [userId, userId]
        );

        return rows;
    }

    static async getPublic(userId) {
        const [rows] = await pool.execute(
            `
                ${SELECT_FIELDS}

                WHERE g.type = 'public'
                    AND g.moderation_status = 'approved'

                ${NO_BLOCK}

                ORDER BY g.created_at DESC, g.id DESC
            `,
            [userId, userId, userId]
        );

        return rows;
    }

    static async findAccessible(giftId, userId) {
        const [rows] = await pool.execute(
            `
                ${SELECT_FIELDS}

                WHERE g.id = ?

                AND (
                    g.sender_id = ?

                    OR (
                        g.moderation_status = 'approved'

                        AND (
                            g.recipient_id = ?
                            OR g.type = 'public'
                        )

                        ${NO_BLOCK}
                    )
                )

                LIMIT 1
            `,
            [
                userId,
                giftId,
                userId,
                userId,
                userId,
                userId
            ]
        );

        return rows[0] || null;
    }

    static async markOpened(giftId, userId) {
        await pool.execute(
            `
                INSERT INTO gift_reads (
                    gift_id,
                    user_id
                )
                VALUES (?, ?)

                ON DUPLICATE KEY UPDATE
                    opened_at = opened_at
            `,
            [giftId, userId]
        );
    }
}

module.exports = GiftsRepository;
