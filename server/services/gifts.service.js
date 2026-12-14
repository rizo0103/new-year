
const GiftsRepository =
    require('../repositories/gifts.repository');

const UsersRepository =
    require('../repositories/users.repository');

const EncryptionService =
    require('./encryption.service');

const AppError =
    require('../utils/app-error');

const {
    validateGift,
    validateId
} = require('../validators/gifts.validator');

class GiftsService {
    static serializeGift(gift, userId) {
        const isOwner =
            gift.sender_id === userId;

        const opened =
            isOwner || Boolean(gift.opened);

        const anonymous =
            Boolean(gift.is_anonymous);

        const hideSender =
            anonymous && !isOwner;

        return {
            id: gift.id,
            type: gift.type,
            style: gift.style,

            sender: hideSender
                ? 'Аноним'
                : gift.sender_name,

            senderId: hideSender
                ? null
                : gift.sender_id,

            recipient: gift.recipient_name,
            recipientId: gift.recipient_id,

            anonymous,
            opened,

            title: opened
                ? EncryptionService.decrypt(
                    gift.title,
                    'title'
                )
                : null,

            message: opened
                ? EncryptionService.decrypt(
                    gift.message,
                    'message'
                )
                : null,

            createdAt: gift.created_at,

            ...(isOwner ? {
                moderationStatus:
                    gift.moderation_status
            } : {})
        };
    }

    static async create(senderId, body) {
        const gift = validateGift(body, senderId);

        if (gift.type === 'personal') {
            const participants =
                await UsersRepository.findDiscoverable(
                    senderId
                );

            const recipient = participants.find(
                user => user.id === gift.recipientId
            );

            if (!recipient) {
                throw new AppError(
                    'Получатель недоступен.',
                    404,
                    'RECIPIENT_UNAVAILABLE'
                );
            }
        }

        const id = await GiftsRepository.create(
            senderId,
            {
                ...gift,

                title: EncryptionService.encrypt(
                    gift.title,
                    'title'
                ),

                message: EncryptionService.encrypt(
                    gift.message,
                    'message'
                )
            }
        );

        return {
            id,
            moderationStatus: gift.type === 'public'
                ? 'pending'
                : 'approved'
        };
    }

    static async getReceived(userId) {
        const gifts =
            await GiftsRepository.getReceived(userId);

        return gifts.map(
            gift => this.serializeGift(gift, userId)
        );
    }

    static async getSent(userId) {
        const gifts =
            await GiftsRepository.getSent(userId);

        return gifts.map(
            gift => this.serializeGift(gift, userId)
        );
    }

    static async getPublic(userId) {
        const gifts =
            await GiftsRepository.getPublic(userId);

        return gifts.map(
            gift => this.serializeGift(gift, userId)
        );
    }

    static async open(giftId, userId) {
        giftId = validateId(giftId);

        const gift =
            await GiftsRepository.findAccessible(
                giftId,
                userId
            );

        if (!gift) {
            throw new AppError(
                'Подарок не найден.',
                404,
                'GIFT_NOT_FOUND'
            );
        }

        const result = this.serializeGift(
            { ...gift, opened: 1 },
            userId
        );

        if (gift.sender_id !== userId) {
            await GiftsRepository.markOpened(
                giftId,
                userId
            );
        }

        return result;
    }
}

module.exports = GiftsService;
