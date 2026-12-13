
class GiftWorkshop {
    constructor() {
        this.form = document.getElementById('gift-form');

        this.styles = [
            {
                id: 'cranberry',
                name: 'Клюквенный'
            },
            {
                id: 'evergreen',
                name: 'Хвойный'
            },
            {
                id: 'ivory',
                name: 'Снежный'
            },
            {
                id: 'midnight',
                name: 'Полночь'
            },
            {
                id: 'burgundy',
                name: 'Бордовый'
            },
            {
                id: 'kraft',
                name: 'Крафтовый'
            }
        ];

        this.users = [];

        this.currentUser = null;
        this.selectedStyle = 'cranberry';

        // Временные данные до авторизации

        this.elements = {
            recipient:
                document.getElementById('recipient'),

            recipientField:
                document.getElementById('recipient-field'),

            options:
                document.getElementById('gift-options'),

            style:
                document.getElementById('gift-style'),

            title:
                document.getElementById('gift-title'),

            message:
                document.getElementById('gift-message'),

            anonymous:
                document.getElementById('anonymous'),

            counter:
                document.getElementById('message-counter'),

            previewGift:
                document.getElementById('preview-gift'),

            previewTitle:
                document.getElementById('preview-title'),

            previewMessage:
                document.getElementById('preview-message'),

            previewAuthor:
                document.getElementById('preview-author'),

            status:
                document.getElementById('form-status')
        };

        this.init();
    }


    init() {
        this.renderRecipients();

        this.recipientSelect = new UISelect(
            this.elements.recipient,
            {
                searchable: true,
                avatars: true,
                icon: 'user',
                placeholder: 'Выбери получателя',
                searchPlaceholder: 'Поиск участника...'
            }
        );

        this.renderStyles();
        this.bindEvents();

        this.updateGiftType();

        // Автоматический выбор получателя

        this.applyRecipientFromURL();

        this.updatePreview();
    }
    renderRecipients() {
        const users = this.users.filter(
            user => user.id !== this.currentUser.id
        );

        users.forEach(user => {
            const option = document.createElement('option');

            option.value = user.id;
            option.textContent = user.name;

            this.elements.recipient.appendChild(option);
        });
    }

    renderStyles() {
        this.elements.options.replaceChildren();

        this.styles.forEach(style => {
            const button = document.createElement('button');

            button.type = 'button';
            button.className = 'gift-option';
            button.dataset.style = style.id;

            const image = document.createElement('img');

            image.src = `/assets/gifts/${style.id}.webp`;
            image.alt = '';
            image.draggable = false;

            const name = document.createElement('span');

            name.textContent = style.name;

            button.append(image, name);

            button.addEventListener('click', () => {
                this.selectStyle(style.id);
            });

            this.elements.options.appendChild(button);
        });

        this.updateSelectedStyle();
    }

    selectStyle(styleId) {
        const exists = this.styles.some(
            style => style.id === styleId
        );

        if (!exists) return;

        this.selectedStyle = styleId;
        this.elements.style.value = styleId;

        this.updateSelectedStyle();
        this.updatePreview(true);
    }

    updateSelectedStyle() {
        const buttons =
            this.elements.options.querySelectorAll(
                '.gift-option'
            );

        buttons.forEach(button => {
            const selected =
                button.dataset.style === this.selectedStyle;

            button.classList.toggle(
                'is-selected',
                selected
            );

            button.setAttribute(
                'aria-pressed',
                String(selected)
            );
        });
    }

    getGiftType() {
        return this.form.querySelector(
            'input[name="giftType"]:checked'
        ).value;
    }

    updateGiftType() {
        const isPublic = this.getGiftType() === 'public';

        this.elements.recipientField.hidden = isPublic;
        this.elements.recipient.disabled = isPublic;
        this.elements.recipient.required = !isPublic;

        this.recipientSelect?.sync();
    }

    updatePreview(animate = false) {
        const title =
            this.elements.title.value.trim();

        const message =
            this.elements.message.value;

        this.elements.previewTitle.textContent =
            title || 'С Новым годом!';

        this.elements.previewMessage.textContent =
            message.trim() ||
            'Здесь появится твоё поздравление.';

        this.elements.previewAuthor.textContent =
            this.elements.anonymous.checked
                ? 'Тайный отправитель'
                : this.currentUser.name;

        this.elements.counter.textContent =
            `${message.length} / 1000`;

        const imagePath =
            `/assets/gifts/${this.selectedStyle}.webp`;

        if (
            this.elements.previewGift.getAttribute('src')
            !== imagePath
        ) {
            this.elements.previewGift.src = imagePath;
        }

        if (animate) {
            this.animatePreview();
        }
    }

    animatePreview() {
        const image = this.elements.previewGift;

        image.classList.remove('is-changing');

        // Перезапуск CSS-анимации
        void image.offsetWidth;

        image.classList.add('is-changing');
    }

    bindEvents() {
        this.form.addEventListener('input', () => {
            this.elements.status.textContent = '';
            this.updatePreview();
        });

        this.form.addEventListener('change', () => {
            this.elements.status.textContent = '';
            this.updateGiftType();
            this.updatePreview();
        });

        this.form.addEventListener('submit', event => {
            event.preventDefault();
            this.prepareGift();
        });

        this.form.addEventListener('reset', () => {
            requestAnimationFrame(() => {
                this.selectStyle('cranberry');
                this.updateGiftType();
                this.updatePreview();
                this.elements.status.textContent = '';
            });
        });
    }

    getGiftData() {
        const type = this.getGiftType();

        return {
            type: type,

            recipientId: type === 'personal'
                ? Number(this.elements.recipient.value)
                : null,

            style: this.selectedStyle,

            title:
                this.elements.title.value.trim(),

            message:
                this.elements.message.value.trim(),

            anonymous:
                this.elements.anonymous.checked
        };
    }

    prepareGift() {
        const gift = this.getGiftData();

        if (!gift.title || !gift.message) {
            this.elements.status.textContent =
                'Заполни заголовок и поздравление.';

            return;
        }

        if (gift.type === 'personal') {
            const recipientExists = this.users.some(
                user => user.id === gift.recipientId
            );

            if (
                !recipientExists ||
                gift.recipientId === this.currentUser.id
            ) {
                this.elements.status.textContent =
                    'Выбери получателя подарка.';

                return;
            }
        }

        console.log('Prepared gift:', gift);

        this.elements.status.textContent =
            'Подарок подготовлен! ' +
            'Это тестовый режим — отправка пока не подключена.';
    }


    applyRecipientFromURL() {
        const params = new URLSearchParams(
            window.location.search
        );

        const recipientId = params.get('recipient');

        if (!recipientId) return;

        const recipient = this.users.find(user =>
            String(user.id) === recipientId &&
            user.id !== this.currentUser.id
        );

        if (!recipient) return;

        const personalRadio = this.form.querySelector(
            'input[name="giftType"][value="personal"]'
        );

        personalRadio.checked = true;

        this.updateGiftType();

        this.recipientSelect.select(
            String(recipient.id)
        );
    }


    setRecipients(users) {
        this.users = users;

        const select = document.getElementById(
            'recipient'
        );

        const placeholder =
            document.createElement('option');

        placeholder.value = '';

        placeholder.textContent =
            'Выберите получателя';

        placeholder.disabled = true;

        placeholder.selected = true;

        select.replaceChildren(placeholder);

        for (const user of users) {
            const option =
                document.createElement('option');

            option.value = String(user.id);

            option.textContent =
                `${user.name} (@${user.username})`;

            select.appendChild(option);
        }
    }

    async loadRecipients() {
        const user =
            await Session.requireAuth();

        if (!user) return;

        this.currentUser = user;

        const { users } =
            await API.get('/users');

        this.setRecipients(users);

        // Данные уже получены с сервера.
        this.applyRecipientFromURL();

        // Если такой метод есть в текущем классе,
        // обновляем существующий предпросмотр.
        if (typeof this.updatePreview === 'function') {
            this.updatePreview();
        }
    }

}


document.addEventListener(
    'DOMContentLoaded',

    async () => {
        try {
            const user =
                await Session.requireAuth();

            if (!user) return;

            const workshop =
                new GiftWorkshop();

            window.giftWorkshop =
                workshop;

            await workshop.loadRecipients();

        } catch (error) {
            if (error.status === 401) {
                window.location.replace('/login');

                return;
            }

            const status =
                document.getElementById(
                    'workshop-status'
                );

            if (status) {
                status.textContent =
                    'Не удалось загрузить получателей. ' +
                    error.message;
            }
        }
    }
);
