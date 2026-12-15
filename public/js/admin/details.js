const AdminDetails = (() => {
    const ui = AdminUI;

    function create(onUpdate) {
        const dialog = document.getElementById('admin-dialog');
        const body = document.getElementById('admin-dialog-body');
        const title = document.getElementById('admin-dialog-title');
        const notice = document.getElementById('admin-dialog-status');
        const close = document.getElementById('admin-close');
        let request;
        let opener;
        let dirty = false;
        let busy = false;

        function canClose() {
            return !busy && (!dirty || window.confirm('Закрыть панель без сохранения?'));
        }

        close.addEventListener('click', () => { if (canClose()) dialog.close(); });
        dialog.addEventListener('cancel', event => { if (!canClose()) event.preventDefault(); });
        dialog.addEventListener('close', () => {
            request?.abort();
            body.replaceChildren();
            ui.notice(notice);
            dirty = false;
            if (opener?.isConnected) opener.focus();
            else document.getElementById('admin-title').focus();
        });

        async function open(type, id, trigger = document.activeElement) {
            request?.abort();
            request = new AbortController();
            const signal = request.signal;
            const labels = { gift: 'Поздравление', user: 'Участник', report: 'Жалоба' };
            const paths = { gift: '/gifts/', user: '/users/', report: '/reports/' };
            title.textContent = labels[type] + ' №' + id;
            dirty = false;
            ui.notice(notice);
            ui.state(body, 'Загрузка…');
            if (!dialog.open) {
                opener = trigger;
                dialog.showModal();
            }
            close.focus();
            try {
                const data = await ui.get(paths[type] + id, {}, signal);
                if (signal.aborted) return;
                if (type === 'gift') showGift(data.gift);
                if (type === 'user') showUser(data.user, data.audit);
                if (type === 'report') showReport(data.report);
            } catch (error) {
                if (!signal.aborted) {
                    ui.state(body, error.message, 'error');
                    body.append(ui.button('Повторить', () => open(type, id)));
                }
            }
        }

        function changeForm(label, endpoint, payload, fields = [], focusFirst = true, changed = () => true) {
            const form = ui.element('form', '', 'admin-editor');
            const reason = ui.element('textarea');
            reason.required = true;
            reason.maxLength = 500;
            reason.rows = 3;
            const submit = ui.button(label, () => {}, true);
            submit.type = 'submit';
            form.append(...fields, ui.field('Причина решения (до 500 символов)', reason), submit);
            form.addEventListener('input', () => { dirty = true; });
            form.addEventListener('submit', async event => {
                event.preventDefault();
                if (busy) return;
                if (!changed()) {
                    ui.notice(notice, 'В поздравлении нет изменений.', 'warning');
                    return;
                }
                if (!window.confirm(label + '?')) return;
                busy = true;
                submit.disabled = close.disabled = true;
                ui.notice(notice, 'Сохранение…');
                try {
                    await API.patch('/admin' + endpoint, { ...payload(), reason: reason.value });
                    dirty = false;
                    dialog.close();
                    onUpdate();
                } catch (error) {
                    ui.notice(notice, error.message, 'error');
                    if (error.status === 409) {
                        const reload = ui.button('Загрузить заново', () => {
                            if (!dirty || window.confirm('Сбросить несохранённые изменения?')) {
                                form.closest('dialog').close();
                                onUpdate('Данные обновлены. Открой запись снова.', 'information');
                            }
                        });
                        if (!form.querySelector('[data-reload]')) {
                            reload.dataset.reload = 'true';
                            form.append(reload);
                        }
                    }
                } finally {
                    busy = false;
                    submit.disabled = close.disabled = false;
                }
            });
            body.append(form);
            if (focusFirst) (form.querySelector('input, select, textarea') || reason).focus();
        }

        function showGift(gift) {
            const article = ui.element('div', '', 'admin-message');
            article.append(ui.element('h3', gift.title), ui.element('p', gift.message));
            body.replaceChildren(ui.details([
                ['Упаковка', gift.style], ['Отправитель', gift.sender_name + ' · @' + gift.sender_username + ' · #' + gift.sender_id],
                ['Получатель', gift.recipient_name ? gift.recipient_name + ' · #' + gift.recipient_id : 'Для всех'],
                ['Тип', gift.type === 'personal' ? 'Личное' : 'Публичное'], ['Анонимная отправка', gift.is_anonymous ? 'Да' : 'Нет'],
                ['Модерация', ui.status(gift.moderation_status)], ['Создано', ui.date(gift.created_at)],
                ['Версия', gift.version], ['Редактирование', gift.edited_at ? ui.date(gift.edited_at) + ' · администратор №' + (gift.edited_by ?? '—') : '—']
            ]), article);
            const actions = ui.element('div', '', 'admin-actions');
            const endpoint = '/gifts/' + gift.id;
            const approveLabel = gift.moderation_status === 'hidden' ? 'Восстановить' : 'Одобрить';
            const setStatus = () => {
                if (body.querySelector('form')) return;
                const hidden = gift.moderation_status === 'hidden';
                const pending = gift.moderation_status === 'pending';
                const options = hidden || pending ? [['approved', approveLabel], ['hidden', 'Скрыть']] : [['hidden', 'Скрыть']];
                const input = ui.select(options.filter(([value]) => value !== gift.moderation_status));
                actions.hidden = true;
                changeForm('Подтвердить решение', endpoint, () => ({ version: gift.version, moderationStatus: input.value }),
                    [ui.field('Действие', input)]);
            };
            actions.append(ui.button('Редактировать', () => {
                if (body.querySelector('form')) return;
                actions.hidden = true;
                article.hidden = true;
                const headline = ui.element('input');
                headline.value = gift.title;
                headline.required = true;
                const message = ui.element('textarea');
                message.value = gift.message;
                message.required = true;
                message.rows = 7;
                const status = ui.select([[gift.moderation_status, 'Без изменения'], ...[['approved', approveLabel], ['hidden', 'Скрыть']]
                    .filter(([value]) => value !== gift.moderation_status)]);
                const count = (input, max) => {
                    const label = ui.element('small');
                    const update = () => {
                        const length = Array.from(input.value).length;
                        label.textContent = length + ' / ' + max;
                        input.setCustomValidity(length > max ? 'Превышен лимит символов.' : '');
                    };
                    input.addEventListener('input', update);
                    update();
                    return label;
                };
                changeForm('Сохранить изменения', endpoint, () => ({
                    title: headline.value, message: message.value, moderationStatus: status.value, version: gift.version
                }), [ui.field('Заголовок', headline), count(headline, 60), ui.field('Поздравление', message),
                    count(message, 1000), ui.field('Модерация', status)], true,
                () => headline.value.trim() !== gift.title || message.value.trim() !== gift.message || status.value !== gift.moderation_status);
            }), ui.button('Модерация', setStatus));
            const history = ui.element('div');
            const loadHistory = ui.button('История изменений', async () => {
                const signal = request.signal;
                loadHistory.disabled = true;
                ui.state(history, 'Загрузка истории…');
                try {
                    const { revisions } = await ui.get(endpoint + '/revisions', {}, signal);
                    if (signal.aborted) return;
                    if (revisions.length) {
                        const previousText = ui.element('div');
                        history.replaceChildren(ui.table(['Версия', 'Прежний статус', 'Администратор', 'Причина', 'Дата', 'Действия'],
                            revisions.map(item => [item.version, ui.status(item.moderation_status), '#' + item.admin_id,
                                item.reason, ui.date(item.created_at), ui.button('Читать', async () => {
                                    const content = ui.element('section', '', 'admin-message');
                                    previousText.replaceChildren(content);
                                    ui.state(content, 'Загрузка версии…');
                                    try {
                                        const { revision } = await ui.get(endpoint + '/revisions/' + item.version, {}, signal);
                                        if (!signal.aborted && content.isConnected) {
                                            content.replaceChildren(ui.element('h3', 'Версия ' + revision.version + ' · ' + revision.title),
                                                ui.element('p', revision.message));
                                        }
                                    } catch (error) {
                                        if (!signal.aborted && content.isConnected) ui.state(content, error.message, 'error');
                                    }
                                })])), previousText);
                    } else ui.state(history, 'История изменений отсутствует.');
                } catch (error) {
                    if (!signal.aborted) ui.state(history, error.message, 'error');
                } finally { loadHistory.disabled = false; }
            });
            actions.append(loadHistory);
            body.append(actions, history);
        }

        function showUser(user, history) {
            body.replaceChildren(UIAvatar.create(user, 'lg'), ui.details([
                ['Имя', user.name], ['Username', '@' + user.username], ['Роль', user.role === 'admin' ? 'Администратор' : 'Участник'],
                ['Статус', ui.status(user.status)], ['Видимость профиля', user.discoverable ? 'Видим' : 'Скрыт'],
                ['Отправлено', user.sent], ['Получено', user.received], ['Регистрация', ui.date(user.created_at)]
            ]));
            const related = ui.link('Связанные поздравления', '#messages?userId=' + user.id);
            related.addEventListener('click', () => dialog.close());
            body.append(related);
            if (history.length) body.append(ui.element('h3', 'Последние действия'),
                ui.table(['Действие', 'Администратор', 'Причина', 'Дата'], history.map(event => [
                    ui.actions[event.action], event.admin_name || '#' + event.admin_id, event.reason, ui.date(event.created_at)
                ])));
            if (user.role === 'user') {
                const status = user.status === 'active' ? 'blocked' : 'active';
                changeForm(status === 'blocked' ? 'Заблокировать' : 'Разблокировать',
                    '/users/' + user.id + '/status', () => ({ status }), [], false);
            }
        }

        function showReport(report) {
            body.replaceChildren(ui.details([
                ['Подарок', '#' + report.gift_id], ['Заявитель', report.reporter_name + ' · #' + report.reporter_id],
                ['Статус', ui.status(report.status)], ['Создана', ui.date(report.created_at)], ['Рассмотрена', ui.date(report.reviewed_at)]
            ]), ui.element('p', report.reason, 'admin-message'));
            body.append(ui.button('Открыть связанное поздравление', () => {
                if (canClose()) open('gift', report.gift_id);
            }));
            if (report.status === 'pending') {
                const status = ui.select([['reviewed', 'Рассмотрена'], ['dismissed', 'Отклонена']]);
                changeForm('Сохранить решение', '/reports/' + report.id, () => ({ status: status.value }),
                    [ui.field('Решение', status)], false);
            }
        }
        return { open };
    }
    return { create };
})();
