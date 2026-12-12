
const AuthService =
    require('../services/auth.service');

const {
    createCsrfToken
} = require('../middleware/csrf.middleware');

const {
    sessionName,
    cookieOptions
} = require('../config/session');

function regenerateSession(req) {
    return new Promise((resolve, reject) => {
        req.session.regenerate(error => {
            if (error) return reject(error);

            resolve();
        });
    });
}

function saveSession(req) {
    return new Promise((resolve, reject) => {
        req.session.save(error => {
            if (error) return reject(error);

            resolve();
        });
    });
}

async function createUserSession(req, userId) {
    await regenerateSession(req);

    req.session.userId = userId;

    req.session.authenticatedAt =
        Date.now();

    req.session.csrfToken =
        createCsrfToken();

    await saveSession(req);
}

class AuthController {
    static async register(req, res, next) {
        try {
            const user =
                await AuthService.register(
                    req.body
                );

            await createUserSession(
                req,
                user.id
            );

            res.status(201).json({
                success: true,

                data: {
                    user,

                    csrfToken:
                        req.session.csrfToken
                }
            });

        } catch (error) {
            next(error);
        }
    }

    static async login(req, res, next) {
        try {
            const user =
                await AuthService.login(
                    req.body
                );

            await createUserSession(
                req,
                user.id
            );

            res.json({
                success: true,

                data: {
                    user,

                    csrfToken:
                        req.session.csrfToken
                }
            });

        } catch (error) {
            next(error);
        }
    }

    static async me(req, res, next) {
        try {
            res.json({
                success: true,

                data: {
                    user:
                        AuthService.serializeUser(
                            req.user
                        )
                }
            });

        } catch (error) {
            next(error);
        }
    }

    static async logout(req, res, next) {
        try {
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

            res.json({
                success: true
            });

        } catch (error) {
            next(error);
        }
    }
}

module.exports = AuthController;
