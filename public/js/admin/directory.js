const AdminDirectory = (() => {
    const ui = AdminUI;
    const statusOptions = keys => keys.map(key => [key, ui.statuses[key]]);
    const yesNo = [['1', 'Да'], ['0', 'Нет']];
    const giftFilters = [
        ['q', 'Поиск', 'search'], ['type', 'Тип', [['personal', 'Личное'], ['public', 'Публичное']]],
        ['anonymous', 'Анонимность', yesNo], ['opened', 'Открытие личного', [['1', 'Открыт'], ['0', 'Не открыт']]],
        ['edited', 'Изменено администрацией', yesNo], ['senderId', 'ID отправителя', 'number'],
        ['recipientId', 'ID получателя', 'number'], ['from', 'Дата с', 'date'], ['to', 'Дата по', 'date'],
        ['sort', 'Сортировка', [['newest', 'Сначала новые'], ['oldest', 'Сначала старые']]]
    ];
    const giftHeaders = ['ID', 'Упаковка', 'Отправитель', 'Получатель', 'Тип', 'Анонимность', 'Модерация', 'Открытие', 'Создано', 'Правка', 'Действия'];
    const giftRow = (gift, open) => [
        gift.id, gift.style, gift.sender_name + ' · #' + gift.sender_id + ' · @' + gift.sender_username,
        gift.recipient_name ? gift.recipient_name + ' · #' + gift.recipient_id : 'Для всех',
        gift.type === 'personal' ? 'Личное' : 'Публичное', gift.is_anonymous ? 'Анонимная отправка' : 'Нет',
        ui.status(gift.moderation_status), gift.opened === null ? 'Для каждого участника' : gift.opened ? 'Открыт' : 'Не открыт',
        ui.date(gift.created_at), gift.edited_at ? 'Да' : 'Нет',
        ui.button('Просмотр', event => open('gift', gift.id, event.currentTarget))
    ];
    const definitions = {
        users: {
            path: '/users', key: 'users',
            fields: [['q', 'ID, имя или username', 'search'], ['status', 'Статус', statusOptions(['active', 'blocked'])],
                ['role', 'Роль', [['admin', 'Администратор'], ['user', 'Участник']]],
                ['discoverable', 'Видимость профиля', [['1', 'Видим'], ['0', 'Скрыт']]],
                ['sort', 'Сортировка', [['newest', 'Дата регистрации'], ['name', 'Имя'], ['id', 'ID'], ['sent', 'Отправленные подарки']]]],
            headers: ['ID', 'Аватар', 'Имя', 'Username', 'Роль', 'Статус', 'Профиль', 'Отправлено', 'Получено', 'Регистрация', 'Действия'],
            row: (user, open) => [user.id, UIAvatar.create(user, 'sm'), user.name, '@' + user.username,
                user.role === 'admin' ? 'Администратор' : 'Участник', ui.status(user.status), user.discoverable ? 'Видим' : 'Скрыт',
                user.sent, user.received, ui.date(user.created_at), ui.button('Открыть', event => open('user', user.id, event.currentTarget))]
        },
        messages: {
            path: '/gifts', key: 'gifts',
            fields: [...giftFilters, ['moderationStatus', 'Модерация', statusOptions(['pending', 'approved', 'hidden'])]],
            headers: giftHeaders, row: giftRow
        },
        moderation: {
            path: '/gifts', key: 'gifts', defaults: { moderationStatus: 'pending' },
            fields: giftFilters,
            headers: giftHeaders, row: giftRow
        },
        reports: {
            path: '/reports', key: 'reports', defaults: { status: 'pending' },
            fields: [['status', 'Статус жалобы', statusOptions(['pending', 'reviewed', 'dismissed'])]],
            headers: ['ID', 'Подарок', 'Заявитель', 'Причина', 'Статус', 'Создана', 'Рассмотрена', 'Действия'],
            row: (report, open) => [report.id, '#' + report.gift_id, report.reporter_name + ' · #' + report.reporter_id,
                report.reason, ui.status(report.status), ui.date(report.created_at), ui.date(report.reviewed_at),
                ui.button('Открыть', event => open('report', report.id, event.currentTarget))]
        },
        audit: {
            path: '/audit', key: 'events',
            fields: [['adminId', 'ID администратора', 'number'], ['action', 'Действие', Object.entries(ui.actions)],
                ['targetType', 'Тип объекта', Object.entries(ui.targets)], ['targetId', 'ID объекта', 'number'],
                ['from', 'Дата с', 'date'], ['to', 'Дата по', 'date']],
            headers: ['ID', 'Администратор', 'Действие', 'Тип объекта', 'Объект', 'Причина', 'Дата'],
            row: event => [event.source === 'gift' ? 'Старый №' + event.id : event.id,
                (event.admin_name || '—') + ' · #' + event.admin_id, ui.actions[event.action],
                ui.targets[event.target_type], event.target_id, event.reason, ui.date(event.created_at)]
        }
    };

    function render(section, container, signal, open, initialQuery) {
        const config = definitions[section];
        const toolbar = ui.element('form', '', 'admin-filters');
        const results = ui.element('div');
        const pagination = ui.element('div', '', 'admin-pagination');
        const controls = new Map();
        let page = 1;
        let debounce;
        let request;
        const defaults = { ...config.defaults, ...initialQuery };
        let moderationNav;
        if (section === 'moderation') {
            const states = ['pending', 'approved', 'hidden'];
            if (!states.includes(defaults.moderationStatus)) defaults.moderationStatus = 'pending';
            moderationNav = ui.element('nav', '', 'admin-actions admin-moderation-nav');
            moderationNav.setAttribute('aria-label', 'Статусы модерации');
            for (const status of states) {
                const link = ui.link(ui.statuses[status], '#moderation?moderationStatus=' + status);
                if (status === defaults.moderationStatus) link.setAttribute('aria-current', 'page');
                moderationNav.append(link);
            }
        }

        for (const [name, label, type] of config.fields) {
            const input = Array.isArray(type) ? ui.select([['', 'Все'], ...type]) : ui.element('input');
            if (!Array.isArray(type)) input.type = type;
            if (type === 'search') input.maxLength = 100;
            if (type === 'number') { input.min = 1; input.max = 4294967295; }
            input.value = defaults[name] ?? '';
            if (name === 'sort' && !input.value) input.value = 'newest';
            controls.set(name, input);
            toolbar.append(ui.field(label, input));
        }
        if (initialQuery.userId) toolbar.append(ui.element('span', 'Подарки участника №' + initialQuery.userId));
        let userId = initialQuery.userId;
        toolbar.append(ui.button('Сбросить', () => {
            userId = undefined;
            for (const [name, input] of controls) input.value = config.defaults?.[name] ?? (name === 'sort' ? 'newest' : '');
            toolbar.querySelector(':scope > span')?.remove();
            firstPage();
        }));
        const limit = ui.select([['25', '25'], ['50', '50'], ['100', '100']]);
        const size = ui.field('На странице', limit);
        const previous = ui.button('Назад', () => { page--; load(); });
        const next = ui.button('Далее', () => { page++; load(); });
        const total = ui.element('span');
        total.setAttribute('aria-live', 'polite');
        pagination.append(previous, total, next, size);
        pagination.hidden = true;
        container.replaceChildren(toolbar, results, pagination);
        if (moderationNav) container.prepend(moderationNav);

        async function load() {
            clearTimeout(debounce);
            request?.abort();
            const current = new AbortController();
            request = current;
            const query = { page, limit: limit.value, userId };
            if (moderationNav) query.moderationStatus = defaults.moderationStatus;
            for (const [name, input] of controls) query[name] = input.value;
            previous.disabled = next.disabled = true;
            ui.state(results, 'Загрузка…');
            try {
                const data = await ui.get(config.path, query, current.signal);
                if (signal.aborted || current.signal.aborted) return;
                const meta = data.pagination;
                if (page > Math.max(1, meta.totalPages)) {
                    page = Math.max(1, meta.totalPages);
                    return load();
                }
                const records = data[config.key];
                if (records.length) results.replaceChildren(ui.table(config.headers, records.map(record => config.row(record, open))));
                else ui.state(results, 'По этим параметрам ничего не найдено.');
                total.textContent = 'Страница ' + (meta.totalPages ? page : 0) + ' из ' + meta.totalPages + ' · Всего ' + meta.total;
                previous.disabled = page <= 1;
                next.disabled = page >= meta.totalPages;
                pagination.hidden = false;
            } catch (error) {
                if (signal.aborted || current.signal.aborted) return;
                pagination.hidden = true;
                ui.state(results, error.message, 'error');
                results.append(ui.button('Повторить', load));
            }
        }

        function firstPage() {
            page = 1;
            load();
        }
        toolbar.addEventListener('submit', event => { event.preventDefault(); firstPage(); });
        for (const input of controls.values()) {
            if (input.type === 'search') input.addEventListener('input', () => {
                request?.abort();
                clearTimeout(debounce);
                debounce = setTimeout(firstPage, 300);
            });
            else input.addEventListener('change', firstPage);
        }
        limit.addEventListener('change', firstPage);
        signal.addEventListener('abort', () => { clearTimeout(debounce); request?.abort(); }, { once: true });
        load();
        return load;
    }
    return { render };
})();
