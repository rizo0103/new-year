require('dotenv').config();

const EncryptionService =
    require('./server/services/encryption.service');

const text = 'С Новым годом 2027!';

const encrypted = EncryptionService.encrypt(
    text,
    'message'
);

const decrypted = EncryptionService.decrypt(
    encrypted,
    'message'
);

console.log('Original:', text);
console.log('Encrypted:', encrypted);
console.log('Decrypted:', decrypted);
console.log('Success:', text === decrypted);