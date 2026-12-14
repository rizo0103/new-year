
const crypto = require('crypto');

const AppError =
    require('../utils/app-error');

const allowedOrigins = new Set(
    [
        process.env.APP_URL,
        ...(process.env.APP_ALLOWED_ORIGINS || '')
            .split(',')
            .map(value => value.trim())
            .filter(Boolean)
    ].map(value => {
        const url = new URL(value);

        if (!['http:', 'https:'].includes(url.protocol)) {
            throw new Error('Expected an HTTP or HTTPS origin');
        }

        return url.origin;
    })
);

function getRequestOrigin(req) {
    const origin = req.get('Origin');

    if (origin !== undefined) return origin;

    const referer = req.get('Referer');

    if (!referer) return null;

    try {
        return new URL(referer).origin;
    } catch {
        return null;
    }
}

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

    if (!allowedOrigins.has(getRequestOrigin(req))) {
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
