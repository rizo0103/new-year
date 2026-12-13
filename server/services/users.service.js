
const UsersRepository =
    require('../repositories/users.repository');

const AuthService =
    require('./auth.service');

const AppError =
    require('../utils/app-error');

const {
    validateProfileUpdate
} = require('../validators/users.validator');

class UsersService {
    static serializeParticipant(user) {
        return {
            id: user.id,
            name: user.name,
            username: user.username,
            avatar: user.avatar,
            createdAt: user.created_at
        };
    }

    static async getParticipants(currentUserId) {
        const users =
            await UsersRepository.findDiscoverable(
                currentUserId
            );

        return users.map(
            user => this.serializeParticipant(user)
        );
    }

    static async getProfile(userId) {
        const user =
            await UsersRepository.findById(userId);

        if (!user || user.status !== 'active') {
            throw new AppError(
                'Пользователь не найден.',
                404,
                'USER_NOT_FOUND'
            );
        }

        const stats =
            await UsersRepository.getStats(userId);

        return {
            ...AuthService.serializeUser(user),
            stats
        };
    }

    static async updateProfile(userId, body) {
        const data =
            validateProfileUpdate(body);

        const user =
            await UsersRepository.updateProfile(
                userId,
                data
            );

        if (!user || user.status !== 'active') {
            throw new AppError(
                'Пользователь не найден.',
                404,
                'USER_NOT_FOUND'
            );
        }

        return this.getProfile(userId);
    }
}

module.exports = UsersService;
