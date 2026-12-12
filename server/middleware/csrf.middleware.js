
const crypto = require('crypto');

const AppError =
    require('../utils/app-error');

const appOrigin = new URL(
    process.env.APP_URL
).origin;

function createCsrfToken() {
    return crypto.randomBytes(32)
        .toString('hex');
}

function getCsrfToken(req, res) {
    if (!req.session.csrfToken) {
        req.session.csrfToken =
            createCsrfToken();
    }

    req.session.save(error => {
        if (error) {
            return res.status(500).json({
                success: false,
                error: {
                    code: 'SESSION_ERROR',
                    message: 'Ошибка создания сессии.'
                }
            });
        }

        res.set('Cache-Control', 'no-store');

        res.json({
            success: true,

            data: {
                csrfToken:
                    req.session.csrfToken
            }
        });
    });
}

function csrfProtection(req, res, next) {
    const safeMethods = [
        'GET',
        'HEAD',
        'OPTIONS'
    ];

    if (safeMethods.includes(req.method)) {
        return next();
    }

    if (
        req.get('Origin') !== appOrigin
    ) {
        return next(
            new AppError(
                'Недопустимый источник запроса.',
                403,
                'INVALID_ORIGIN'
            )
        );
    }

    const expected =
        req.session?.csrfToken;

    const received =
        req.get('X-CSRF-Token');

    if (
        typeof expected !== 'string' ||
        typeof received !== 'string' ||
        !/^[a-f0-9]{64}$/.test(received) ||
        expected.length !== received.length
    ) {
        return next(
            new AppError(
                'Недействительный токен безопасности.',
                403,
                'INVALID_CSRF_TOKEN'
            )
        );
    }

    const valid = crypto.timingSafeEqual(
        Buffer.from(expected),
        Buffer.from(received)
    );

    if (!valid) {
        return next(
            new AppError(
                'Недействительный токен безопасности.',
                403,
                'INVALID_CSRF_TOKEN'
            )
        );
    }

    next();
}

module.exports = {
    getCsrfToken,
    csrfProtection,
    createCsrfToken
};
