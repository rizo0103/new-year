const AppError = require('../utils/app-error');

const USERNAME_PATTERN =
    /^[a-z0-9_]{3,24}$/;

function invalid(message) {
    throw new AppError(
        message,
        400,
        'VALIDATION_ERROR'
    );
}

function validateBody(body) {
    if (
        !body ||
        typeof body !== 'object' ||
        Array.isArray(body)
    ) {
        invalid('Некорректные данные запроса.');
    }
}

function normalizeUsername(value) {
    if (typeof value !== 'string') {
        invalid('Введи имя пользователя.');
    }

    const username =
        value.trim().toLowerCase();

    if (!USERNAME_PATTERN.test(username)) {
        invalid(
            'Username должен содержать от 3 до 24 ' +
            'латинских букв, цифр или знаков _.'
        );
    }

    return username;
}

function validateRegister(body) {
    validateBody(body);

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

    const username =
        normalizeUsername(body.username);

    const password = body.password;

    if (
        typeof password !== 'string' ||
        Array.from(password).length < 15 ||
        Array.from(password).length > 128
    ) {
        invalid(
            'Пароль должен содержать ' +
            'от 15 до 128 символов.'
        );
    }

    if (
        body.discoverable !== undefined &&
        typeof body.discoverable !== 'boolean'
    ) {
        invalid(
            'Некорректная настройка конфиденциальности.'
        );
    }

    return {
        name,
        username,
        password,

        discoverable:
            body.discoverable === true
    };
}

function validateLogin(body) {
    validateBody(body);

    const username =
        normalizeUsername(body.username);

    const password = body.password;

    if (
        typeof password !== 'string' ||
        password.length === 0 ||
        Array.from(password).length > 128
    ) {
        invalid('Некорректный пароль.');
    }

    return {
        username,
        password
    };
}

module.exports = {
    validateRegister,
    validateLogin
};
