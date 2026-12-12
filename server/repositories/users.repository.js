const { pool } = require('../config/database');

class UsersRepository {
    static async findByUsername(username) {
        const [rows] = await pool.execute(
            `
                SELECT
                    id,
                    name,
                    username,
                    password_hash,
                    avatar,
                    role,
                    status,
                    discoverable,
                    created_at
                FROM users
                WHERE username = ?
                LIMIT 1
            `,
            [username]
        );

        return rows[0] || null;
    }

    static async findById(id) {
        const [rows] = await pool.execute(
            `
                SELECT
                    id,
                    name,
                    username,
                    avatar,
                    role,
                    status,
                    discoverable,
                    created_at
                FROM users
                WHERE id = ?
                LIMIT 1
            `,
            [id]
        );

        return rows[0] || null;
    }

    static async create({
        name,
        username,
        passwordHash,
        discoverable
    }) {
        const [result] = await pool.execute(
            `
                INSERT INTO users (
                    name,
                    username,
                    password_hash,
                    discoverable
                )
                VALUES (?, ?, ?, ?)
            `,
            [
                name,
                username,
                passwordHash,
                discoverable ? 1 : 0
            ]
        );

        return this.findById(
            result.insertId
        );
    }
}

module.exports = UsersRepository;
