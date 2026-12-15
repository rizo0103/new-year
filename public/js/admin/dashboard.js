const AdminDashboard = (() => {
    const ui = AdminUI;
    const metrics = {
        users: 'Участники', activeUsers: 'Активные аккаунты', gifts: 'Поздравления', personal: 'Личные',
        publicGifts: 'Публичные', anonymous: 'Анонимные', opened: 'Открытые подарки',
        pending: 'На модерации', hidden: 'Скрытые', reports: 'Жалобы в очереди'
    };
    const eventLabels = {
        registration: 'Регистрация участника', gift: 'Создание подарка', report: 'Поступление жалобы',
        approve: 'Одобрение подарка', hide: 'Скрытие подарка', restore: 'Восстановление подарка'
    };

    function chart(points) {
        const card = ui.element('div', '', 'admin-chart');
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('viewBox', '0 0 640 225');
        svg.setAttribute('role', 'img');
        svg.setAttribute('aria-label', 'Регистрации и отправленные поздравления по дням');
        const max = points.reduce((value, point) => Math.max(value, point.users, point.gifts), 1);

        function draw(tag, attributes, text) {
            const node = document.createElementNS(svg.namespaceURI, tag);
            for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
            if (text !== undefined) node.textContent = text;
            svg.append(node);
        }

        const x = index => 48 + index * 572 / Math.max(points.length - 1, 1);
        const y = value => 185 - value * 157 / max;
        for (const value of new Set([0, Math.round(max / 2), max])) {
            draw('line', { x1: 48, x2: 620, y1: y(value), y2: y(value), stroke: '#344057' });
            draw('text', { x: 40, y: y(value) + 4, 'text-anchor': 'end' }, value);
        }
        for (const [key, color] of [['users', '#a3ceb5'], ['gifts', '#e4c692']]) {
            if (points.length === 1) draw('circle', { cx: x(0), cy: y(points[0][key]), r: 4, fill: color });
            else draw('polyline', { points: points.map((point, index) => x(index) + ',' + y(point[key])).join(' '),
                fill: 'none', stroke: color, 'stroke-width': 2 });
        }
        const last = points.length - 1;
        for (const index of new Set([0, Math.floor(last / 2), last])) {
            if (points[index]) draw('text', { x: x(index), y: 210, 'text-anchor': index === last && last > 0 ? 'end' : 'start' },
                points[index].day.slice(5));
        }
        const legend = ui.element('div', '', 'admin-legend');
        legend.append(ui.element('span', 'Регистрации'), ui.element('span', 'Поздравления'));
        const data = ui.element('details');
        data.append(ui.element('summary', 'Данные по дням'));
        data.addEventListener('toggle', () => {
            if (data.open && data.children.length === 1) {
                data.append(ui.table(['Дата', 'Регистрации', 'Поздравления'], points.map(point => [point.day, point.users, point.gifts])));
            }
        });
        card.append(legend, svg, data);
        return card;
    }

    async function render(container, signal, setCounts) {
        const data = await ui.get('/stats', {}, signal);
        if (signal.aborted) return;
        setCounts(data.counts);
        const grid = ui.element('div', '', 'admin-metrics');
        for (const [key, label] of Object.entries(metrics)) {
            const card = ui.element('div', label, 'admin-metric');
            card.append(ui.element('strong', data.counts[key]));
            grid.append(card);
        }
        const quick = ui.element('div', '', 'admin-actions');
        for (const [hash, label] of [['users', 'Участники'], ['messages', 'Поздравления'], ['moderation', 'Очередь модерации'], ['reports', 'Жалобы в очереди']]) {
            quick.append(ui.link(label, '#' + hash));
        }
        const period = ui.select([['7', 'Последние 7 дней'], ['30', 'Последние 30 дней'], ['all', 'Весь период']]);
        const graph = ui.element('div');
        let generation = 0;
        async function loadChart() {
            const request = ++generation;
            ui.state(graph, 'Загрузка активности…');
            try {
                const { activity } = await ui.get('/activity', { period: period.value }, signal);
                if (!signal.aborted && generation === request) graph.replaceChildren(chart(activity));
            } catch (error) {
                if (!signal.aborted && generation === request) ui.state(graph, error.message, 'error');
            }
        }
        period.addEventListener('change', loadChart);
        const events = ui.element('ul', '', 'admin-event-list');
        for (const event of data.events) {
            events.append(ui.element('li', (eventLabels[event.event_type] || event.event_type) +
                ' №' + event.target_id + ' · ' + ui.date(event.created_at)));
        }
        container.replaceChildren(grid, ui.element('h2', 'Быстрые действия'), quick,
            ui.element('h2', 'Активность · Душанбе'), ui.field('Период', period), graph,
            ui.element('h2', 'Последние события'), data.events.length ? events : ui.element('p', 'Событий пока нет.'));
        await loadChart();
    }
    return { render };
})();
