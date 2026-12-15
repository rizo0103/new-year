const AppError = require('../utils/app-error');
const { validateId, validateGiftText } = require('./gifts.validator');

function invalid(message) {
    throw new AppError(message, 400, 'VALIDATION_ERROR');
}

function choice(value, allowed) {
    if (value === undefined || value === '') return undefined;
    if (!allowed.includes(value)) invalid('Недопустимое значение фильтра или статуса.');
    return value;
}

function date(value) {
    if (!value) return undefined;
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        invalid('Некорректная дата.');
    }
    const parsed = new Date(value);
    if (!Number.isFinite(+parsed) || parsed.toISOString().slice(0, 10) !== value || value < '1970-01-02' || value > '2038-01-18') {
        invalid('Некорректная дата.');
    }
    return value;
}

function filters(input, choices = {}, ids = []) {
    const page = Number(input.page ?? 1);
    const limit = Number(input.limit ?? 25);
    if (!Number.isSafeInteger(page) || page < 1 || page > 1000000 || ![25, 50, 100].includes(limit)) {
        invalid('Некорректная страница или размер страницы.');
    }
    if (input.q !== undefined && (typeof input.q !== 'string' || input.q.length > 100)) {
        invalid('Некорректный поисковый запрос.');
    }
    const result = { page, limit, q: input.q?.trim().replace(/^@/, ''), from: date(input.from), to: date(input.to) };
    if (result.from && result.to && result.from > result.to) invalid('Проверь период.');
    for (const [key, allowed] of Object.entries(choices)) result[key] = choice(input[key], allowed);
    for (const key of ids) {
        if (input[key] !== undefined && input[key] !== '') result[key] = validateId(input[key]);
    }
    return result;
}

function reason(value) {
    const normalized = typeof value === 'string' ? value.trim() : '';
    if (!normalized || Array.from(normalized).length > 500) invalid('Укажи причину от 1 до 500 символов.');
    return normalized;
}

function fields(body, allowed) {
    if (!body || typeof body !== 'object' || Array.isArray(body) ||
        Object.keys(body).some(key => !allowed.includes(key))) invalid('Недопустимые поля запроса.');
}

function giftEdit(body) {
    fields(body, ['title', 'message', 'moderationStatus', 'reason', 'version']);
    if (!Number.isSafeInteger(body.version) || body.version < 1 || body.version > 4294967295) {
        invalid('Обнови запись перед сохранением.');
    }
    const text = body.title !== undefined || body.message !== undefined ? validateGiftText(body) : null;
    const status = choice(body.moderationStatus, ['pending', 'approved', 'hidden']);
    if (!text && !status) invalid('Нет изменений.');
    return { text, status, version: body.version, reason: reason(body.reason) };
}

function statusChange(body, allowed) {
    fields(body, ['status', 'reason']);
    const status = choice(body.status, allowed);
    if (!status) invalid('Укажи статус.');
    return { status, reason: reason(body.reason) };
}

module.exports = { filters, choice, reason, fields, giftEdit, statusChange };
