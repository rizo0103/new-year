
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

router.get('/stats', AdminController.stats);
router.get('/activity', AdminController.activity);
router.get('/users', AdminController.getUsers);
router.get('/users/:id', AdminController.getUser);
router.patch('/users/:id/status', AdminController.updateUser);
router.get('/gifts/:id/revisions', AdminController.revisions);
router.get('/gifts/:id/revisions/:version', AdminController.revision);
router.get('/reports', AdminController.getReports);
router.get('/reports/:id', AdminController.getReport);
router.patch('/reports/:id', AdminController.updateReport);
router.get('/audit', AdminController.getAudit);
router.get('/settings', AdminController.settings);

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
