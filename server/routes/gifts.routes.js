
const express = require('express');

const { rateLimit } =
    require('express-rate-limit');

const GiftsController =
    require('../controllers/gifts.controller');

const { requireAuth } =
    require('../middleware/auth.middleware');

const router = express.Router();
const { GIFT_SEND_LIMIT } = require('../config/gift-policy');

router.use((req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
});

router.use(requireAuth);

const sendLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,

    limit: GIFT_SEND_LIMIT,

    keyGenerator: req => String(req.user.id),

    standardHeaders: 'draft-8',

    legacyHeaders: false,

    message: {
        success: false,
        error: {
            code: 'GIFT_LIMIT_EXCEEDED',
            message: 'Превышен лимит отправки подарков.'
        }
    }
});

router.get('/received', GiftsController.received);
router.get('/sent', GiftsController.sent);
router.get('/public', GiftsController.public);

router.post(
    '/',
    sendLimiter,
    GiftsController.create
);

router.post('/:id/open', GiftsController.open);
router.post('/:id/report', GiftsController.report);

module.exports = router;
