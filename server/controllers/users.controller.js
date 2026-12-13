const UsersService = require('../services/users.service');

class UsersController {
    static async getParticipants(req, res, next) {
        try {
            const users =
                await UsersService.getParticipants(
                    req.user.id
                );

            res.json({
                success: true,
                data: {
                    users,
                    total: users.length
                }
            });

        } catch (error) {
            next(error);
        }
    }

    static async getProfile(req, res, next) {
        try {
            const user =
                await UsersService.getProfile(
                    req.user.id
                );

            res.json({
                success: true,
                data: {
                    user
                }
            });

        } catch (error) {
            next(error);
        }
    }

    static async updateProfile(req, res, next) {
        try {
            const user =
                await UsersService.updateProfile(
                    req.user.id,
                    req.body
                );

            res.json({
                success: true,
                data: {
                    user
                }
            });

        } catch (error) {
            next(error);
        }
    }
}

module.exports = UsersController;
