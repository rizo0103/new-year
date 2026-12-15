document.addEventListener('DOMContentLoaded', async () => {
    const ui = AdminUI;
    const sections = {
        dashboard: ['Обзор', 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z'],
        users: ['Участники', 'M4 20v-2a4 4 0 014-4h4a4 4 0 014 4v2M14 6a4 4 0 11-8 0 4 4 0 018 0zm5 8a4 4 0 013 4v2'],
        messages: ['Поздравления', 'M3 5h18v14H3zM3 6l9 7 9-7'],
        moderation: ['Модерация', 'M12 2l8 4v6c0 5-5 8-8 10-3-2-8-5-8-10V6zm-4 10 3 3 5-6'],
        reports: ['Жалобы', 'M5 22V3m0 1c5-4 9 4 15 0v10c-6 4-10-4-15 0'],
        audit: ['Журнал действий', 'M5 3h14v18H5zM8 8h8m-8 4h8m-8 4h5'],
        settings: ['Настройки', 'M4 6h16M4 12h16M4 18h16M8 3v6m8 0v6m-7 0v6']
    };
    const title = document.getElementById('admin-title');
    const breadcrumb = document.getElementById('admin-breadcrumb');
    const notice = document.getElementById('admin-notice');
    const nav = document.getElementById('admin-nav');
    const toggle = document.getElementById('admin-menu-toggle');
    const container = document.getElementById('admin-section');
    const tokens = {};
    const links = {};
    let view;
    let reload;
    const dialog = AdminDetails.create((message = 'Изменения сохранены.', kind = 'success') => {
        ui.notice(notice, message, kind);
        reload?.();
        refreshCounts();
    });

    for (const [key, [label, path]] of Object.entries(sections)) {
        const link = ui.element('a');
        link.href = '#' + key;
        const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        icon.setAttribute('viewBox', '0 0 24 24');
        icon.setAttribute('aria-hidden', 'true');
        const line = document.createElementNS(icon.namespaceURI, 'path');
        line.setAttribute('d', path);
        icon.append(line);
        link.append(icon, ui.element('span', label));
        if (key === 'moderation' || key === 'reports') {
            tokens[key] = ui.element('span', '', 'admin-count');
            tokens[key].hidden = true;
            link.append(tokens[key]);
        }
        links[key] = link;
        nav.append(link);
    }

    function setCounts(counts) {
        for (const [name, count] of [['moderation', counts.pending], ['reports', counts.reports]]) {
            tokens[name].textContent = count;
            tokens[name].hidden = false;
            tokens[name].setAttribute('aria-label', 'В очереди: ' + count);
        }
    }

    async function refreshCounts() {
        try { setCounts((await ui.get('/stats')).counts); }
        catch (error) { if (error.status === 401) window.location.replace('/login'); }
    }

    function menu(open) {
        nav.classList.toggle('is-open', open);
        toggle.setAttribute('aria-expanded', open);
    }

    toggle.addEventListener('click', () => menu(!nav.classList.contains('is-open')));
    nav.addEventListener('keydown', event => {
        if (event.key === 'Escape' && nav.classList.contains('is-open')) {
            menu(false);
            toggle.focus();
        }
    });

    async function navigate(focus = false) {
        view?.abort();
        view = new AbortController();
        const signal = view.signal;
        reload = null;
        const [hash, query] = location.hash.slice(1).split('?');
        const route = Object.hasOwn(sections, hash) ? hash : 'dashboard';
        const label = sections[route][0];
        title.textContent = label;
        breadcrumb.textContent = 'Администрирование / ' + label;
        document.title = label + ' · New Year 2027';
        for (const [key, link] of Object.entries(links)) {
            if (key === route) link.setAttribute('aria-current', 'page');
            else link.removeAttribute('aria-current');
        }
        menu(false);
        if (focus) title.focus();
        ui.notice(notice);
        ui.state(container, 'Загрузка…');
        try {
            if (route === 'dashboard') {
                await AdminDashboard.render(container, signal, setCounts);
            } else if (route === 'settings') {
                const settings = await ui.get('/settings', {}, signal);
                if (signal.aborted) return;
                container.replaceChildren(ui.details([
                    ['Приложение', settings.name], ['Версия', settings.version], ['Среда', settings.environment],
                    ['MySQL', settings.database ? 'Подключён' : 'Недоступен'],
                    ['Шифрование', settings.encryption ? 'Настроено · ' + settings.algorithm : 'Не настроено'],
                    ['Отправка подарков', 'До ' + settings.giftSendLimit + ' в час'], ['Модерация', settings.moderation],
                    ['Часовой пояс', settings.timezone], ['Срок хранения истории', settings.revisionsRetentionDays + ' дней']
                ]));
            } else {
                if (tokens.moderation.hidden) refreshCounts();
                const params = new URLSearchParams(query);
                reload = AdminDirectory.render(route, container, signal, dialog.open, {
                    userId: route === 'messages' ? params.get('userId') : undefined,
                    ...(route === 'moderation' ? { moderationStatus: params.get('moderationStatus') } : {})
                });
            }
        } catch (error) {
            if (signal.aborted) return;
            if (error.status === 401) window.location.replace('/login');
            else {
                ui.state(container, error.message, 'error');
                container.append(ui.button('Повторить', () => navigate()));
            }
        }
    }

    const logout = document.getElementById('admin-logout');
    logout.addEventListener('click', async () => {
        logout.disabled = true;
        try {
            await API.post('/auth/logout');
            Session.setUser(null);
            window.location.replace('/login');
        } catch (error) {
            ui.notice(notice, error.message, 'error');
            logout.disabled = false;
        }
    });

    try {
        const user = await Session.requireAuth();
        if (!user) return;
        document.getElementById('admin-account-name').textContent = user.name;
        document.getElementById('admin-avatar').replaceChildren(UIAvatar.create(user, 'sm'));
        window.addEventListener('hashchange', () => navigate(true));
        await navigate();
    } catch (error) {
        ui.state(container, error.message, 'error');
    }
});
