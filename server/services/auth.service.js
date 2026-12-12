
const argon2 = require('argon2');

const { randomBytes } = require('crypto');

const UsersRepository =
    require('../repositories/users.repository');

const AppError =
    require('../utils/app-error');

const {
    validateRegister,
    validateLogin
} = require('../validators/auth.validator');

const HASH_OPTIONS = {
    type: argon2.argon2id,
    memoryCost: 19456,
    timeCost: 2,
    parallelism: 1
};

let dummyHash = null;

class AuthService {
    static async initialize() {
        if (dummyHash) return;

        dummyHash = await argon2.hash(
            randomBytes(32).toString('hex'),

            HASH_OPTIONS
        );
    }

    static serializeUser(user) {
        return {
            id: user.id,
            name: user.name,
            username: user.username,
            avatar: user.avatar,
            role: user.role,
            discoverable:
                Boolean(user.discoverable),
            createdAt: user.created_at
        };
    }

    static async register(body) {
        const data = validateRegister(body);

        const passwordHash = await argon2.hash(
            data.password,
            HASH_OPTIONS
        );

        try {
            const user =
                await UsersRepository.create({
                    name: data.name,
                    username: data.username,
                    passwordHash,
                    discoverable:
                        data.discoverable
                });

            return this.serializeUser(user);

        } catch (error) {
            if (
                error.code === 'ER_DUP_ENTRY'
            ) {
                throw new AppError(
                    'Не удалось зарегистрировать аккаунт. ' +
                    'Попробуй другое имя пользователя.',

                    409,

                    'USERNAME_UNAVAILABLE'
                );
            }

            throw error;
        }
    }

    static async login(body) {
        const data = validateLogin(body);

        const user =
            await UsersRepository.findByUsername(
                data.username
            );

        if (!dummyHash) {
            throw new Error(
                'AuthService is not initialized'
            );
        }

        const passwordHash = user
            ? user.password_hash
            : dummyHash;

        const passwordMatches =
            await argon2.verify(
                passwordHash,
                data.password
            );

        if (
            !user ||
            !passwordMatches ||
            user.status !== 'active'
        ) {
            throw new AppError(
                'Неверное имя пользователя или пароль.',
                401,
                'INVALID_CREDENTIALS'
            );
        }

        return this.serializeUser(user);
    }
}

module.exports = AuthService;
