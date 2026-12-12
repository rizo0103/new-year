require('dotenv').config();

const {
    pool,
    testConnection,
    closePool
} = require('./server/config/database');

const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(express.static(
    path.join(__dirname, 'public')
));

app.get('/api/health', (req, res) => {

    if (process.env.NODE_ENV === 'development') {
        app.get('/api/health/database', async (req, res) => {
            try {
                await pool.execute('SELECT 1');

                res.json({
                    status: 'ok',
                    database: 'connected'
                });
            } catch (error) {
                console.error(
                    '[Database Health]',
                    error.code
                );

                res.status(503).json({
                    status: 'error',
                    database: 'unavailable'
                });
            }
        });
    }
});

app.get('/gifts/create', (req, res) => {
    res.sendFile(
        path.join(__dirname, 'public', 'workshop.html')
    );
});

app.get('/users', (req, res) => {
    res.sendFile(
        path.join(__dirname, 'public', 'participants.html')
    );
});

app.get('/gifts', (req, res) => {
    res.sendFile(
        path.join(__dirname, 'public', 'collection.html')
    );
});

const authPages = {
    '/login': 'login.html',
    '/register': 'register.html',
    '/profile': 'profile.html'
};

Object.entries(authPages).forEach(([route, file]) => {
    app.get(route, (req, res) => {
        res.sendFile(
            path.join(__dirname, 'public', file)
        );
    });
});


let server;

async function startServer() {
    const connected = await testConnection();

    if (!connected) {
        console.error(
            '[Application] Unable to start'
        );

        await closePool();
        process.exit(1);
    }

    server = app.listen(PORT, () => {
        console.log(
            `[Application] Server running on port ${PORT}`
        );
    });
}

async function shutdown() {
    console.log('[Application] Shutting down');

    if (server) {
        server.close(async () => {
            await closePool();
            process.exit(0);
        });
    } else {
        await closePool();
        process.exit(0);
    }
}

process.once('SIGINT', shutdown);
process.once('SIGTERM', shutdown);

startServer().catch(error => {
    console.error(
        '[Application] Startup failed:',
        error.code || error.name
    );

    process.exit(1);
});
