
const AppError = require('../utils/app-error');

function invalid(message) {
    throw new AppError(
        message,
        400,
        'VALIDATION_ERROR'
    );
}

function validateProfileUpdate(body) {
    if (
        !body ||
        typeof body !== 'object' ||
        Array.isArray(body)
    ) {
        invalid('Некорректные данные запроса.');
    }

    const allowedFields = [
        'name',
        'discoverable'
    ];

    const unknownFields = Object.keys(body)
        .filter(
            key => !allowedFields.includes(key)
        );

    if (unknownFields.length > 0) {
        invalid('Переданы недопустимые поля.');
    }

    if (typeof body.name !== 'string') {
        invalid('Введи имя.');
    }

    const name = body.name.trim();

    if (
        name.length < 2 ||
        name.length > 50
    ) {
        invalid(
            'Имя должно содержать от 2 до 50 символов.'
        );
    }

    if (typeof body.discoverable !== 'boolean') {
        invalid(
            'Некорректная настройка конфиденциальности.'
        );
    }

    return {
        name,
        discoverable: body.discoverable
    };
}

module.exports = {
    validateProfileUpdate
};
