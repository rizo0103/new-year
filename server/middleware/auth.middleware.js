
const UsersRepository =
    require('../repositories/users.repository');

const AppError =
    require('../utils/app-error');

const {
    sessionName,
    cookieOptions
} = require('../config/session');

async function requireAuth(req, res, next) {
    try {
        const userId = req.session?.userId;

        if (!userId) {
            throw new AppError(
                'Необходимо авторизоваться.',
                401,
                'AUTH_REQUIRED'
            );
        }

        const user =
            await UsersRepository.findById(userId);

        if (!user || user.status !== 'active') {
            await new Promise((resolve, reject) => {
                req.session.destroy(error => {
                    if (error) return reject(error);

                    resolve();
                });
            });

            res.clearCookie(
                sessionName,
                cookieOptions
            );

            throw new AppError(
                'Необходимо авторизоваться.',
                401,
                'AUTH_REQUIRED'
            );
        }

        req.user = user;

        next();

    } catch (error) {
        next(error);
    }
}

function requireAdmin(req, res, next) {
    if (req.user?.role !== 'admin') {
        return next(
            new AppError(
                'Недостаточно прав.',
                403,
                'ACCESS_DENIED'
            )
        );
    }

    next();
}

module.exports = {
    requireAuth,
    requireAdmin
};
