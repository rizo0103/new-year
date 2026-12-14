
const { pool } = require('../config/database');

const EncryptionService =
    require('./encryption.service');

const AppError =
    require('../utils/app-error');

const {
    validateId,
    validateGiftText
} = require('../validators/gifts.validator');

class AdminService {
    static async getGifts(page = 1) {
        const limit = 50;
        const offset = (page - 1) * limit;

        const [rows] = await pool.execute(
            `
                SELECT
                    g.id,
                    g.sender_id,
                    g.recipient_id,
                    g.type,
                    g.style,
                    g.is_anonymous,
                    g.moderation_status,
                    g.created_at,

                    s.name AS sender_name,
                    s.username AS sender_username,

                    r.name AS recipient_name

                FROM gifts g

                JOIN users s ON s.id = g.sender_id

                LEFT JOIN users r
                    ON r.id = g.recipient_id

                ORDER BY g.created_at DESC, g.id DESC

                LIMIT ? OFFSET ?
            `,
            [limit, offset]
        );

        return rows;
    }

    static async getGift(giftId, adminId) {
        giftId = validateId(giftId);

        const [rows] = await pool.execute(
            `
                SELECT
                    g.*,
                    s.name AS sender_name,
                    s.username AS sender_username,
                    r.name AS recipient_name

                FROM gifts g

                JOIN users s ON s.id = g.sender_id

                LEFT JOIN users r
                    ON r.id = g.recipient_id

                WHERE g.id = ?

                LIMIT 1
            `,
            [giftId]
        );

        const gift = rows[0];

        if (!gift) {
            throw new AppError(
                'Подарок не найден.',
                404,
                'GIFT_NOT_FOUND'
            );
        }

        const result = {
            ...gift,

            title: EncryptionService.decrypt(
                gift.title,
                'title'
            ),

            message: EncryptionService.decrypt(
                gift.message,
                'message'
            )
        };

        await pool.execute(
            `
                INSERT INTO gift_audit_logs (
                    gift_id,
                    admin_id,
                    action
                )
                VALUES (?, ?, 'view')
            `,
            [giftId, adminId]
        );

        return result;
    }

    static async updateGift(giftId, adminId, body) {
        giftId = validateId(giftId);

        if (!body || typeof body !== 'object') {
            throw new AppError(
                'Некорректные данные.',
                400,
                'VALIDATION_ERROR'
            );
        }

        const allowed = [
            'title',
            'message',
            'moderationStatus',
            'reason'
        ];

        if (Object.keys(body).some(
            key => !allowed.includes(key)
        )) {
            throw new AppError(
                'Недопустимые поля.',
                400,
                'VALIDATION_ERROR'
            );
        }

        const reason = typeof body.reason === 'string'
            ? body.reason.trim()
            : '';

        if (!reason || reason.length > 500) {
            throw new AppError(
                'Укажи причину изменения.',
                400,
                'REASON_REQUIRED'
            );
        }

        const hasText =
            body.title !== undefined ||
            body.message !== undefined;

        const hasStatus =
            body.moderationStatus !== undefined;

        if (!hasText && !hasStatus) {
            throw new AppError(
                'Нет изменений.',
                400,
                'NO_CHANGES'
            );
        }

        const updates = [];
        const values = [];
        const actions = [];

        if (hasText) {
            const { title, message } =
                validateGiftText(body);

            updates.push('title = ?', 'message = ?');

            values.push(
                EncryptionService.encrypt(title, 'title'),

                EncryptionService.encrypt(
                    message,
                    'message'
                )
            );

            actions.push('edit');
        }

        if (hasStatus) {
            if (!['approved', 'hidden'].includes(
                body.moderationStatus
            )) {
                throw new AppError(
                    'Недопустимый статус.',
                    400,
                    'VALIDATION_ERROR'
                );
            }

            updates.push('moderation_status = ?');

            values.push(body.moderationStatus);

            actions.push(
                body.moderationStatus === 'approved'
                    ? 'approve'
                    : 'hide'
            );
        }

        const connection = await pool.getConnection();

        try {
            await connection.beginTransaction();

            const [rows] = await connection.execute(
                'SELECT id FROM gifts WHERE id = ? FOR UPDATE',
                [giftId]
            );

            if (!rows.length) {
                throw new AppError(
                    'Подарок не найден.',
                    404,
                    'GIFT_NOT_FOUND'
                );
            }

            await connection.execute(
                `
                    UPDATE gifts

                    SET ${updates.join(', ')}

                    WHERE id = ?
                `,
                [...values, giftId]
            );

            for (const action of actions) {
                await connection.execute(
                    `
                        INSERT INTO gift_audit_logs (
                            gift_id,
                            admin_id,
                            action,
                            reason
                        )
                        VALUES (?, ?, ?, ?)
                    `,
                    [giftId, adminId, action, reason]
                );
            }

            await connection.commit();

            return { id: giftId };

        } catch (error) {
            await connection.rollback();
            throw error;

        } finally {
            connection.release();
        }
    }
}

module.exports = AdminService;
