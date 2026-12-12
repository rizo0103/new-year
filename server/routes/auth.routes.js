
const express = require('express');

const {
    rateLimit
} = require('express-rate-limit');

const AuthController =
    require('../controllers/auth.controller');

const {
    requireAuth
} = require('../middleware/auth.middleware');

const {
    getCsrfToken
} = require('../middleware/csrf.middleware');

const router = express.Router();

const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,

    limit: 15,

    standardHeaders: 'draft-8',

    legacyHeaders: false,

    skipSuccessfulRequests: true,

    message: {
        success: false,

        error: {
            code: 'TOO_MANY_ATTEMPTS',

            message:
                'Слишком много попыток входа. ' +
                'Попробуй немного позже.'
        }
    }
});

const registerLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,

    limit: 10,

    standardHeaders: 'draft-8',

    legacyHeaders: false,

    message: {
        success: false,

        error: {
            code: 'TOO_MANY_REQUESTS',

            message:
                'Превышен лимит регистрации. ' +
                'Попробуй позже.'
        }
    }
});

router.use((req, res, next) => {
    res.set('Cache-Control', 'no-store');

    next();
});

router.get(
    '/csrf',
    getCsrfToken
);

router.post(
    '/register',
    registerLimiter,
    AuthController.register
);

router.post(
    '/login',
    loginLimiter,
    AuthController.login
);

router.get(
    '/me',
    requireAuth,
    AuthController.me
);

router.post(
    '/logout',
    AuthController.logout
);

module.exports = router;
