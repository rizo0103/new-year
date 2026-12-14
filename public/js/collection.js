
class GiftCollection {
    static styles = [
        'cranberry',
        'evergreen',
        'ivory',
        'midnight',
        'burgundy',
        'kraft'
    ];

    static arrowIcon = `
        <svg
            class="collection-item-arrow"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.5"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
        >
            <path d="m9 6 6 6-6 6"/>
        </svg>
    `;

    constructor(gifts) {
        this.activeTab = 'received';

        this.giftOpening = new GiftOpening();

        this.elements = {
            tabs: document.getElementById(
                'collection-tabs'
            ),

            panel: document.getElementById(
                'collection-panel'
            ),

            toolbar: document.querySelector(
                '.collection-toolbar'
            ),

            search: document.getElementById(
                'collection-search'
            ),

            clear: document.getElementById(
                'collection-clear'
            ),

            filter: document.getElementById(
                'collection-filter'
            ),

            filterField: document.getElementById(
                'collection-filter-field'
            ),

            sort: document.getElementById(
                'collection-sort'
            ),

            list: document.getElementById(
                'collection-list'
            ),

            count: document.getElementById(
                'collection-count'
            ),

            empty: document.getElementById(
                'collection-empty'
            ),

            emptyTitle: document.getElementById(
                'collection-empty-title'
            ),

            emptyMessage: document.getElementById(
                'collection-empty-message'
            )
        };

        this.gifts = gifts;

        this.init();
    }

    init() {
        this.tabs = new UITabs(
            this.elements.tabs,
            {
                onChange: value => {
                    this.changeTab(value);
                }
            }
        );

        this.filterSelect = new UISelect(
            this.elements.filter,
            { searchable: false }
        );

        this.sortSelect = new UISelect(
            this.elements.sort,
            { searchable: false }
        );

        this.bindEvents();

        this.updateTabCounts();
        this.render();
        this.applyTabFromURL();
    }

    changeTab(value) {
        this.activeTab = value;

        this.elements.panel.setAttribute(
            'aria-labelledby',
            `${value}-tab`
        );

        this.elements.search.value = '';
        this.elements.filter.value = 'all';

        const isSent = value === 'sent';

        this.elements.filterField.hidden = isSent;
        this.elements.filter.disabled = isSent;

        this.elements.toolbar.classList.toggle(
            'is-sent',
            isSent
        );

        this.filterSelect.sync();

        this.render();
    }

    getSender(gift) {
        return gift.anonymous
            ? 'Тайный отправитель'
            : gift.sender || 'Тайный отправитель';
    }

    getVisibleTitle(gift) {
        if (
            this.activeTab !== 'sent' &&
            !gift.opened
        ) {
            return 'Новогодний подарок';
        }

        return gift.title;
    }

    normalize(value) {
        return String(value || '')
            .trim()
            .toLocaleLowerCase()
            .replace(/ё/g, 'е');
    }

    getFilteredGifts() {
        const query = this.normalize(
            this.elements.search.value
        );

        const filter = this.elements.filter.value;
        const sort = this.elements.sort.value;

        let gifts = [
            ...this.gifts[this.activeTab]
        ];

        if (this.activeTab !== 'sent') {
            if (filter === 'opened') {
                gifts = gifts.filter(
                    gift => gift.opened
                );
            }

            if (filter === 'unopened') {
                gifts = gifts.filter(
                    gift => !gift.opened
                );
            }
        }

        if (query) {
            gifts = gifts.filter(gift => {
                const title = this.normalize(
                    this.getVisibleTitle(gift)
                );

                const person = this.normalize(
                    this.activeTab === 'sent'
                        ? (gift.recipient || 'Для всех')
                        : this.getSender(gift)
                );

                return title.includes(query)
                    || person.includes(query);
            });
        }

        gifts.sort((a, b) => {
            const difference =
                new Date(b.createdAt) -
                new Date(a.createdAt);

            return sort === 'oldest'
                ? -difference
                : difference;
        });

        return gifts;
    }

    formatDate(value) {
        const date = new Date(value);

        if (Number.isNaN(date.getTime())) {
            return '';
        }

        return new Intl.DateTimeFormat('ru-RU', {
            day: 'numeric',
            month: 'long',
            year: 'numeric'
        }).format(date);
    }

    createGift(gift) {
        const button =
            document.createElement('button');

        button.type = 'button';
        button.className = 'collection-item';
        button.dataset.id = gift.id;

        const image =
            document.createElement('img');

        image.className = 'collection-gift-image';

        const style =
            GiftCollection.styles.includes(gift.style)
                ? gift.style
                : 'cranberry';

        image.src = `/assets/gifts/${style}.webp`;
        image.alt = '';
        image.loading = 'lazy';
        image.draggable = false;

        const info = document.createElement('span');

        info.className = 'collection-item-info';

        const title =
            document.createElement('span');

        title.className = 'collection-item-title';
        title.textContent = this.getVisibleTitle(gift);

        const person =
            document.createElement('span');

        person.className = 'collection-item-person';

        if (this.activeTab === 'sent') {
            person.textContent = gift.type === 'public'
                ? 'Для всех'
                : `Для: ${gift.recipient}`;
        } else {
            person.textContent = `От: ${this.getSender(gift)}`;
        }

        const date =
            document.createElement('time');

        date.className = 'collection-item-date';
        date.textContent =
            this.formatDate(gift.createdAt);

        date.dateTime = gift.createdAt;

        info.append(title, person, date);

        const status =
            document.createElement('span');

        status.className = 'collection-item-status';

        if (this.activeTab === 'sent') {
            const moderationLabels = {
                pending: 'На модерации',
                hidden: 'Скрыт'
            };

            status.textContent =
                moderationLabels[gift.moderationStatus] || 'Отправлен';
        } else if (!gift.opened) {
            status.textContent = 'Не открыт';

            status.classList.add('is-unopened');
        } else {
            status.textContent = 'Открыт';
        }

        button.append(image, info, status);

        button.insertAdjacentHTML(
            'beforeend',
            GiftCollection.arrowIcon
        );

        button.addEventListener('click', () => {
            this.openGift(gift, button);
        });

        return button;
    }

    openGift(gift, trigger) {
        this.giftOpening.show(gift, () => this.render());

        const dialog = this.giftOpening.dialog;

        dialog.addEventListener(
            'close',
            () => {
                const replacement = Array.from(
                    this.elements.list.children
                ).find(element =>
                    element.dataset.id === String(gift.id)
                );

                if (replacement) {
                    replacement.focus();
                } else if (trigger.isConnected) {
                    trigger.focus();
                } else {
                    this.elements.search.focus();
                }
            },
            { once: true }
        );
    }

    updateTabCounts() {
        Object.keys(this.gifts).forEach(type => {
            const element = document.getElementById(
                `${type}-count`
            );

            if (element) {
                element.textContent =
                    this.gifts[type].length;
            }
        });
    }

    updateEmptyState(gifts) {
        this.elements.empty.hidden =
            gifts.length !== 0;

        const hasFilters =
            this.elements.search.value.trim() !== '' ||
            (
                this.activeTab !== 'sent' &&
                this.elements.filter.value !== 'all'
            );

        if (hasFilters) {
            this.elements.emptyTitle.textContent =
                'Подарки не найдены';

            this.elements.emptyMessage.textContent =
                'Попробуй изменить поиск или фильтры.';

            return;
        }

        const messages = {
            received: 'Здесь появятся полученные поздравления.',
            sent: 'Ты пока никого не поздравил.',
            public: 'Публичных поздравлений пока нет.'
        };

        this.elements.emptyTitle.textContent =
            'Здесь пока пусто';

        this.elements.emptyMessage.textContent =
            messages[this.activeTab];
    }

    render() {
        const gifts = this.getFilteredGifts();

        const fragment =
            document.createDocumentFragment();

        gifts.forEach(gift => {
            fragment.appendChild(
                this.createGift(gift)
            );
        });

        this.elements.list.replaceChildren(fragment);

        this.elements.count.textContent =
            `Подарков: ${gifts.length}`;

        this.elements.clear.hidden =
            !this.elements.search.value;

        this.updateEmptyState(gifts);
    }

    clearSearch() {
        this.elements.search.value = '';

        this.render();

        this.elements.search.focus();
    }

    bindEvents() {
        this.elements.search.addEventListener(
            'input',
            () => this.render()
        );

        this.elements.filter.addEventListener(
            'change',
            () => this.render()
        );

        this.elements.sort.addEventListener(
            'change',
            () => this.render()
        );

        this.elements.clear.addEventListener(
            'click',
            () => this.clearSearch()
        );

        this.elements.search.addEventListener(
            'keydown',
            event => {
                if (event.key === 'Escape') {
                    event.preventDefault();

                    this.clearSearch();
                }
            }
        );
    }

    applyTabFromURL() {
        const params = new URLSearchParams(
            window.location.search
        );

        const tab = params.get('tab');

        const allowedTabs = [
            'received',
            'sent',
            'public'
        ];

        if (allowedTabs.includes(tab)) {
            this.tabs.select(tab);
        }
    }
}

document.addEventListener(
    'DOMContentLoaded',
    async () => {
        const status = document.getElementById('collection-count');
        status.textContent = 'Загрузка подарков...';

        try {
            const user = await Session.requireAuth();

            if (!user) return;

            const [received, sent, publicGifts] = await Promise.all([
                API.get('/gifts/received'),
                API.get('/gifts/sent'),
                API.get('/gifts/public'),
                ComponentLoader.load('#gift-dialog-mount', 'gift-dialog')
            ]);

            window.collection = new GiftCollection({
                received: received.gifts,
                sent: sent.gifts,
                public: publicGifts.gifts
            });
        } catch (error) {
            if (error.status === 401) {
                window.location.replace('/login');
                return;
            }

            console.error(error);
            status.textContent = 'Не удалось загрузить коллекцию.';
        }
    }
);
