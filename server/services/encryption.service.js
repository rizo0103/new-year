const { randomBytes, createCipheriv, createDecipheriv } = require('node:crypto');
const ALGORITHM = 'aes-256-gcm';
const rawKey = process.env.GIFT_ENCRYPTION_KEY;

if (!rawKey || !/^[A-Za-z0-9_-]{43}$/.test(rawKey)) {
    throw new Error('Invalid GIFT_ENCRYPTION_KEY');
}

const KEY = Buffer.from(rawKey, 'base64url');

if (
    KEY.length !== 32 ||
    KEY.toString('base64url') !== rawKey
) {
    throw new Error('Invalid encryption key format');
}

class EncryptionService {
    static encrypt(value, field) {
        if (typeof value !== 'string') {
            throw new TypeError('Expected a string');
        }

        const iv = randomBytes(12);

        const cipher = createCipheriv(
            ALGORITHM,
            KEY,
            iv,
            { authTagLength: 16 }
        );

        cipher.setAAD(
            Buffer.from(`gift:${field}:v1`)
        );

        const encrypted = Buffer.concat([
            cipher.update(value, 'utf8'),
            cipher.final()
        ]);

        const authTag = cipher.getAuthTag();

        return [
            'v1',
            iv.toString('hex'),
            authTag.toString('hex'),
            encrypted.toString('base64')
        ].join(':');
    }

    static decrypt(value, field) {
        if (typeof value !== 'string') {
            throw new TypeError('Invalid encrypted value');
        }

        const parts = value.split(':');

        if (parts.length !== 4) {
            throw new Error('Invalid encrypted format');
        }

        const [version, iv, tag, content] = parts;

        if (
            version !== 'v1' ||
            !/^[a-f0-9]{24}$/.test(iv) ||
            !/^[a-f0-9]{32}$/.test(tag)
        ) {
            throw new Error('Invalid encrypted format');
        }

        const decipher = createDecipheriv(
            ALGORITHM,
            KEY,
            Buffer.from(iv, 'hex'),
            { authTagLength: 16 }
        );

        decipher.setAAD(
            Buffer.from(`gift:${field}:v1`)
        );

        decipher.setAuthTag(
            Buffer.from(tag, 'hex')
        );

        const decrypted = Buffer.concat([
            decipher.update(
                Buffer.from(content, 'base64')
            ),
            decipher.final()
        ]);

        return decrypted.toString('utf8');
    }
}

module.exports = EncryptionService;
