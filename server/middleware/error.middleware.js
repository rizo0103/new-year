const AppError = require('../utils/app-error');

function errorMiddleware(error, req, res, next) {
    if (res.headersSent) {
        return next(error);
    }

    if (error instanceof AppError) {
        return res.status(error.statusCode).json({
            success: false,
            error: {
                code: error.code,
                message: error.message
            }
        });
    }

    if (error.type === 'entity.parse.failed') {
        return res.status(400).json({
            success: false,
            error: {
                code: 'INVALID_JSON',
                message: 'Некорректный формат запроса.'
            }
        });
    }

    if (error.type === 'entity.too.large') {
        return res.status(413).json({
            success: false,
            error: {
                code: 'PAYLOAD_TOO_LARGE',
                message: 'Слишком большой запрос.'
            }
        });
    }

    console.error(
        '[Server Error]',
        error.name,
        error.code || 'UNKNOWN_ERROR'
    );

    return res.status(500).json({
        success: false,
        error: {
            code: 'INTERNAL_ERROR',
            message:
                'Произошла внутренняя ошибка сервера.'
        }
    });
}

module.exports = errorMiddleware;
