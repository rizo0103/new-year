const AdminUI = (() => {
    const statuses = {
        active: 'Активен', blocked: 'Заблокирован', pending: 'Ожидает проверки',
        approved: 'Одобрен', hidden: 'Скрыт', reviewed: 'Рассмотрена', dismissed: 'Отклонена'
    };
    const actions = {
        view: 'Просмотр', edit: 'Редактирование', approve: 'Одобрение', hide: 'Скрытие', restore: 'Восстановление',
        block: 'Блокировка', unblock: 'Разблокировка', review: 'Рассмотрение', dismiss: 'Отклонение'
    };
    const targets = { gift: 'Подарок', user: 'Участник', report: 'Жалоба' };
    const formatter = new Intl.DateTimeFormat('ru', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Asia/Dushanbe' });

    function element(tag, text = '', className = '') {
        const node = document.createElement(tag);
        node.className = className;
        if (text !== '') node.textContent = text;
        return node;
    }

    function button(label, handler, primary = false) {
        const node = element('button', label, 'button ' + (primary ? 'button-primary' : 'button-secondary'));
        node.type = 'button';
        node.addEventListener('click', handler);
        return node;
    }

    function link(label, href) {
        const node = element('a', label, 'button button-secondary');
        node.href = href;
        return node;
    }

    function field(label, input) {
        const wrapper = element('label', '', 'admin-field');
        wrapper.append(element('span', label), input);
        return wrapper;
    }

    function select(options) {
        const input = element('select');
        for (const [value, title] of options) input.add(new Option(title, value));
        return input;
    }

    function status(value) {
        const node = element('span', statuses[value] || value || '—', 'admin-pill');
        node.dataset.state = value;
        return node;
    }

    function date(value) {
        return value ? formatter.format(new Date(value)) : '—';
    }

    function notice(target, message = '', type = 'information') {
        target.hidden = !message;
        target.dataset.state = type;
        target.textContent = message;
    }

    function table(headers, rows) {
        const wrapper = element('div', '', 'admin-table-wrap');
        wrapper.tabIndex = 0;
        wrapper.setAttribute('role', 'region');
        wrapper.setAttribute('aria-label', 'Таблица результатов');
        const table = element('table', '', 'admin-table');
        const head = table.createTHead().insertRow();
        headers.forEach(name => {
            const cell = element('th', name);
            cell.scope = 'col';
            head.append(cell);
        });
        const body = table.createTBody();
        rows.forEach(values => {
            const row = body.insertRow();
            values.forEach(value => {
                const cell = row.insertCell();
                if (value instanceof Node) cell.append(value);
                else cell.textContent = value ?? '—';
            });
        });
        wrapper.append(table);
        return wrapper;
    }

    function details(entries) {
        const list = element('dl', '', 'admin-details');
        for (const [name, value] of entries) {
            const item = element('dd');
            if (value instanceof Node) item.append(value);
            else item.textContent = value ?? '—';
            list.append(element('dt', name), item);
        }
        return list;
    }

    function get(path, query = {}, signal) {
        const params = new URLSearchParams();
        for (const [key, value] of Object.entries(query)) {
            if (value !== '' && value != null) params.set(key, value);
        }
        return API.request('/admin' + path + (params.size ? '?' + params : ''), { signal });
    }

    function state(container, message, type = 'information') {
        const node = element('p', '', 'admin-state');
        node.setAttribute('role', 'status');
        notice(node, message, type);
        container.replaceChildren(node);
    }

    return { element, button, link, field, select, status, date, notice, table, details, get, state, statuses, actions, targets };
})();
