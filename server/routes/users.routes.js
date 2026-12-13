
const express = require('express');

const UsersController =
    require('../controllers/users.controller');

const {
    requireAuth
} = require('../middleware/auth.middleware');

const router = express.Router();

router.use((req, res, next) => {
    res.set('Cache-Control', 'no-store');

    next();
});

router.use(requireAuth);

router.get(
    '/',
    UsersController.getParticipants
);

router.get(
    '/me',
    UsersController.getProfile
);

router.patch(
    '/me',
    UsersController.updateProfile
);

module.exports = router;
