
const session = require('express-session');

const MySQLStore =
    require('express-mysql-session')(session);

const { pool } = require('./database');

const isProduction =
    process.env.NODE_ENV === 'production';

const sessionSecret =
    process.env.SESSION_SECRET;

if (!sessionSecret || sessionSecret.length < 64) {
    throw new Error(
        'SESSION_SECRET is missing or too short'
    );
}

const sessionName =
    process.env.SESSION_NAME || 'ny.sid';

const maxAge = Number(
    process.env.SESSION_MAX_AGE || 604800000
);

if (!Number.isSafeInteger(maxAge) || maxAge <= 0) {
    throw new Error('Invalid SESSION_MAX_AGE');
}

const sessionStore = new MySQLStore(
    {
        createDatabaseTable: false,
        clearExpired: true,
        checkExpirationInterval: 900000,
        expiration: maxAge,
        endConnectionOnClose: false,
        schema: {
            tableName: 'sessions',
            columnNames: {
                session_id: 'session_id',
                expires: 'expires',
                data: 'data'
            }
        }
    },
    pool
);

const cookieOptions = {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'lax',
    path: '/'
};

const sessionMiddleware = session({
    name: sessionName,
    secret: sessionSecret,
    store: sessionStore,
    resave: false,
    saveUninitialized: false,
    rolling: false,
    cookie: {
        ...cookieOptions,
        maxAge
    }
});

module.exports = {
    sessionMiddleware,
    sessionStore,
    sessionName,
    cookieOptions
};
