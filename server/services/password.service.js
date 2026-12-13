
const {
    scrypt,
    randomBytes,
    timingSafeEqual
} = require('node:crypto');

const { promisify } = require('node:util');

const scryptAsync = promisify(scrypt);

const OPTIONS = {
    N: 32768,
    r: 8,
    p: 3,
    maxmem: 64 * 1024 * 1024
};

const KEY_LENGTH = 64;

class PasswordService {
    static async hash(password) {
        const salt = randomBytes(32)
            .toString('hex');

        const key = await scryptAsync(
            password,
            salt,
            KEY_LENGTH,
            OPTIONS
        );

        return [
            'scrypt',
            'v1',
            salt,
            key.toString('hex')
        ].join('$');
    }

    static async verify(hash, password) {
        if (typeof hash !== 'string') {
            return false;
        }

        const parts = hash.split('$');

        if (parts.length !== 4) {
            return false;
        }

        const [
            algorithm,
            version,
            salt,
            storedKey
        ] = parts;

        if (
            algorithm !== 'scrypt' ||
            version !== 'v1' ||
            !/^[a-f0-9]{64}$/.test(salt) ||
            !/^[a-f0-9]{128}$/.test(storedKey)
        ) {
            return false;
        }

        const derivedKey = await scryptAsync(
            password,
            salt,
            KEY_LENGTH,
            OPTIONS
        );

        const originalKey = Buffer.from(
            storedKey,
            'hex'
        );

        return timingSafeEqual(
            originalKey,
            derivedKey
        );
    }
}

module.exports = PasswordService;
