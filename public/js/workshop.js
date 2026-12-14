
class GiftWorkshop {
    constructor(user) {
        this.form = document.getElementById('gift-form');
        this.isSending = false;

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

        this.currentUser = user;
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
                : (this.currentUser?.name || 'Отправитель');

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


    async prepareGift() {
        if (this.isSending) return;

        const data = this.getGiftData();

        const status = this.elements.status;

        if (
            data.type === 'personal' &&
            !data.recipientId
        ) {
            status.textContent =
                'Выбери получателя.';

            return;
        }

        if (!data.title.trim() || !data.message.trim()) {
            status.textContent =
                'Заполни поздравление.';

            return;
        }

        if (Array.from(data.title).length > 60) {
            status.textContent =
                'Слишком длинный заголовок.';

            return;
        }

        if (Array.from(data.message).length > 1000) {
            status.textContent =
                'Слишком длинное поздравление.';

            return;
        }

        this.isSending = true;

        status.textContent =
            'Отправляем поздравление...';

        try {
            const { gift } = await API.post(
                '/gifts',
                data
            );

            status.textContent =
                gift.moderationStatus === 'pending'
                    ? 'Поздравление отправлено на модерацию.'
                    : 'Подарок успешно отправлен!';

            window.location.assign('/gifts?tab=sent');

        } catch (error) {
            status.textContent = error.message;

        } finally {
            this.isSending = false;
        }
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
        if (!Array.isArray(users)) {
            throw new Error(
                'Некорректный список получателей.'
            );
        }

        this.users = users;

        const select = this.elements.recipient;

        const placeholder =
            document.createElement('option');

        placeholder.value = '';
        placeholder.textContent = 'Выбери получателя';
        placeholder.disabled = true;
        placeholder.selected = true;

        select.replaceChildren(placeholder);

        for (const user of users) {
            const option =
                document.createElement('option');

            option.value = String(user.id);
            option.textContent = user.name;

            option.dataset.name = user.name;
            option.dataset.username = user.username;

            if (user.avatar) {
                option.dataset.avatar = user.avatar;
            }

            select.appendChild(option);
        }

        this.recipientSelect?.sync();
    }

    async loadRecipients() {
        const { users } = await API.get('/users');

        this.setRecipients(users);

        this.applyRecipientFromURL();
        this.updatePreview();
    }


}

document.addEventListener('DOMContentLoaded', async () => {
        const status =
            document.getElementById('form-status');

        try {
            if (status) {
                status.textContent =
                    'Загрузка получателей...';
            }

            const user =
                await Session.requireAuth();

            if (!user) return;

            const workshop =
                new GiftWorkshop(user);

            window.giftWorkshop = workshop;

            await workshop.loadRecipients();

            if (status) {
                status.textContent = '';
            }

        } catch (error) {
            if (error.status === 401) {
                window.location.replace('/login');
                return;
            }

            console.error('[GiftWorkshop]', error);

            if (status) {
                status.textContent =
                    'Не удалось загрузить получателей. ' +
                    error.message;
            }
        }
    }
);
