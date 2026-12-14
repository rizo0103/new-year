
const express = require('express');

const AdminController =
    require('../controllers/admin.controller');

const {
    requireAuth,
    requireAdmin
} = require('../middleware/auth.middleware');

const router = express.Router();

router.use((req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
});

router.use(requireAuth);
router.use(requireAdmin);

router.get(
    '/gifts',
    AdminController.getGifts
);

router.get(
    '/gifts/:id',
    AdminController.getGift
);

router.patch(
    '/gifts/:id',
    AdminController.updateGift
);

module.exports = router;
