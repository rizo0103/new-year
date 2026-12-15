
const mysql = require('mysql2/promise');

const requiredVariables = [
    'DB_HOST',
    'DB_NAME',
    'DB_USER',
    'DB_PASSWORD'
];

for (const variable of requiredVariables) {
    if (!process.env[variable]) {
        throw new Error(
            `Missing environment variable: ${variable}`
        );
    }
}

const pool = mysql.createPool({
    host: process.env.DB_HOST,

    port: Number(
        process.env.DB_PORT || 3306
    ),

    database: process.env.DB_NAME,

    user: process.env.DB_USER,

    password: process.env.DB_PASSWORD,

    charset: 'utf8mb4',

    timezone: 'Z',

    waitForConnections: true,

    connectionLimit: Number(
        process.env.DB_CONNECTION_LIMIT || 5
    ),

    queueLimit: 20,

    connectTimeout: 10000,

    enableKeepAlive: true,

    keepAliveInitialDelay: 0,

    multipleStatements: false
});

async function testConnection() {
    try {
        await pool.execute('SELECT 1');

        console.log('[Database] MySQL connected');

        return true;
    } catch (error) {
        console.error(
            '[Database] Connection failed:',
            error.code || 'UNKNOWN_ERROR'
        );

        return false;
    }
}

async function closePool() {
    await pool.end();
}

async function transaction(operation) {
    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();
        const result = await operation(connection);
        await connection.commit();
        return result;
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
}

module.exports = {
    pool,
    testConnection,
    closePool,
    transaction
};
