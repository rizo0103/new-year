
const AppError = require('../utils/app-error');

const STYLES = [
    'cranberry',
    'evergreen',
    'ivory',
    'midnight',
    'burgundy',
    'kraft'
];

function invalid(message) {
    throw new AppError(
        message,
        400,
        'VALIDATION_ERROR'
    );
}

function validateId(value) {
    const id = typeof value === 'string'
        && /^[1-9]\d*$/.test(value)
        ? Number(value)
        : value;

    if (
        !Number.isSafeInteger(id) ||
        id < 1 ||
        id > 4294967295
    ) {
        invalid('Некорректный идентификатор.');
    }

    return id;
}

function validateGiftText(body) {
    if (
        typeof body.title !== 'string' ||
        typeof body.message !== 'string'
    ) {
        invalid('Заполни текст поздравления.');
    }

    const title = body.title.trim();
    const message = body.message.trim();

    if (
        title.length < 1 ||
        Array.from(title).length > 60
    ) {
        invalid('Заголовок: от 1 до 60 символов.');
    }

    if (
        message.length < 1 ||
        Array.from(message).length > 1000
    ) {
        invalid('Поздравление: от 1 до 1000 символов.');
    }

    return { title, message };
}

function validateGift(body, senderId) {
    if (
        !body ||
        typeof body !== 'object' ||
        Array.isArray(body)
    ) {
        invalid('Некорректные данные.');
    }

    const allowed = [
        'type',
        'recipientId',
        'style',
        'title',
        'message',
        'anonymous'
    ];

    if (Object.keys(body).some(
        key => !allowed.includes(key)
    )) {
        invalid('Переданы недопустимые поля.');
    }

    const { title, message } =
        validateGiftText(body);

    if (!['personal', 'public'].includes(body.type)) {
        invalid('Некорректный тип подарка.');
    }

    if (!STYLES.includes(body.style)) {
        invalid('Некорректная упаковка.');
    }

    if (typeof body.anonymous !== 'boolean') {
        invalid('Некорректная настройка анонимности.');
    }

    let recipientId = null;

    if (body.type === 'personal') {
        recipientId = validateId(body.recipientId);

        if (recipientId === senderId) {
            invalid('Нельзя отправить подарок самому себе.');
        }
    } else if (body.recipientId != null) {
        invalid('Публичный подарок не имеет получателя.');
    }

    return {
        type: body.type,
        recipientId,
        style: body.style,
        title,
        message,
        anonymous: body.anonymous
    };
}

module.exports = {
    validateId,
    validateGift,
    validateGiftText
};
