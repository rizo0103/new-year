require('dotenv').config();

const helmet = require('helmet');
const express = require('express');
const path = require('path');

const { pool, testConnection, closePool } = require('./server/config/database');
const { rateLimit } = require('express-rate-limit');
const { sessionMiddleware, sessionStore } = require('./server/config/session');
const { csrfProtection } = require('./server/middleware/csrf.middleware');
const errorMiddleware = require('./server/middleware/error.middleware');
const usersRoutes = require('./server/routes/users.routes');
const authRoutes = require('./server/routes/auth.routes');
const AuthService = require('./server/services/auth.service');
const giftsRoutes = require('./server/routes/gifts.routes');
const adminRoutes = require('./server/routes/admin.routes');
const { requireAuth, requireAdmin } = require('./server/middleware/auth.middleware');


const app = express();
const PORT = process.env.PORT || 3000;

app.disable('x-powered-by');

const trustProxy = Number(
    process.env.TRUST_PROXY || 0
);

if (trustProxy > 0) {
    app.set('trust proxy', trustProxy);
}

app.use(
    helmet({
        contentSecurityPolicy: {
            directives: {
                defaultSrc: ["'self'"],
                scriptSrc: ["'self'"],
                styleSrc: [
                    "'self'",
                    "'unsafe-inline'"
                ],

                imgSrc: [
                    "'self'",
                    'data:'
                ],
                connectSrc: ["'self'"],
                objectSrc: ["'none'"],
                frameAncestors: ["'none'"],
                upgradeInsecureRequests:
                    process.env.NODE_ENV === 'production'
                        ? []
                        : null
            }
        },
        strictTransportSecurity:
            process.env.NODE_ENV === 'production'
                ? {
                    maxAge: 15552000,
                    includeSubDomains: false
                }
                : false
    })
);

app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

app.get('/favicon.ico', (req, res) => {
    res.redirect('/assets/gifts/cranberry.webp');
});

app.use('/api', rateLimit({
    windowMs: 60 * 1000,
    limit: 120,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: {
        success: false,
        error: {
            code: 'RATE_LIMIT_EXCEEDED',
            message:
                'Слишком много запросов. Попробуй позже.'
        }
    }
}));

app.use('/api', express.json({ limit: '16kb' }));
app.use('/api', sessionMiddleware);
app.use('/api', csrfProtection);
app.use('/api/auth', authRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/gifts', giftsRoutes);
app.use('/api/admin', adminRoutes);

app.get('/admin', (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
}, sessionMiddleware, requireAuth, requireAdmin, (req, res) => {
    res.sendFile(path.join(__dirname, 'server', 'views', 'admin.html'));
}, (error, req, res, next) => {
    if (error.statusCode === 401) return res.redirect('/login');
    if (error.statusCode === 403) {
        return res.status(403).sendFile(path.join(__dirname, 'server', 'views', 'admin-denied.html'));
    }
    next(error);
});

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

app.use('/api', (req, res) => {
    res.status(404).json({
        success: false,
        error: {
            code: 'NOT_FOUND',
            message: 'Маршрут не найден.'
        }
    });
});

app.use(errorMiddleware);

const authPages = {
    '/about': 'about.html',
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

    await sessionStore.onReady();
    await AuthService.initialize();

    console.log('[Auth] Authentication initialized');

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
            await sessionStore.close();
            await closePool();
            process.exit(0);
        });
    } else {
        await sessionStore.close();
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
