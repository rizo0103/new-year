
class GiftOpening {
    constructor() {
        this.dialog = document.getElementById(
            'gift-dialog'
        );

        this.preview = document.getElementById(
            'gift-preview'
        );

        this.card = document.getElementById(
            'greeting-card'
        );

        this.image = document.getElementById(
            'opening-gift-image'
        );

        this.unwrapButton = document.getElementById(
            'unwrap-gift'
        );

        this.closeButton = document.getElementById(
            'gift-close'
        );

        this.currentGift = null;
        this.onOpened = null;

        this.isOpening = false;
        this.animationTimer = null;

        this.bindEvents();
    }

    bindEvents() {
        this.unwrapButton.addEventListener(
            'click',
            () => this.unwrap()
        );

        this.closeButton.addEventListener(
            'click',
            () => this.dialog.close()
        );

        this.dialog.addEventListener(
            'close',
            () => this.reset()
        );
    }

    show(gift, onOpened) {
        this.reset();

        this.currentGift = gift;
        this.onOpened = onOpened;

        this.image.src =
            `/assets/gifts/${gift.style}.webp`;

        const sender =
            gift.sender || 'Тайный отправитель';

        document.getElementById(
            'gift-sender'
        ).textContent = `От: ${sender}`;

        document.getElementById(
            'gift-dialog-title'
        ).textContent = gift.opened
                ? 'Твоё поздравление'
                : 'Для тебя подарок';

        this.dialog.showModal();

        if (gift.opened) {
            this.showCard();
        } else {
            this.unwrapButton.focus();
        }
    }

    unwrap() {
        if (
            this.isOpening ||
            !this.currentGift
        ) return;

        this.isOpening = true;
        this.unwrapButton.disabled = true;

        const reducedMotion = window.matchMedia(
            '(prefers-reduced-motion: reduce)'
        ).matches;

        if (reducedMotion) {
            this.finishOpening();
            return;
        }

        this.image.classList.add('is-opening');

        this.animationTimer = setTimeout(() => {
            this.finishOpening();
        }, 750);
    }

    finishOpening() {
        if (
            !this.currentGift ||
            !this.dialog.open
        ) return;

        this.currentGift.opened = true;

        this.showCard();

        if (typeof this.onOpened === 'function') {
            this.onOpened(this.currentGift);
        }

        this.isOpening = false;
    }

    showCard() {
        const gift = this.currentGift;

        if (!gift) return;

        document.getElementById(
            'greeting-title'
        ).textContent =
            gift.title || 'С Новым годом!';

        document.getElementById(
            'greeting-message'
        ).textContent =
            gift.message || 'Счастливого Нового года!';

        document.getElementById(
            'greeting-author'
        ).textContent =
            gift.sender || 'Тайный отправитель';

        const dateElement = document.getElementById(
            'greeting-date'
        );

        const date = new Date(gift.createdAt);

        if (Number.isNaN(date.getTime())) {
            dateElement.textContent = '';
            dateElement.removeAttribute('datetime');
        } else {
            dateElement.dateTime = date.toISOString();

            dateElement.textContent =
                new Intl.DateTimeFormat('ru-RU', {
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric'
                }).format(date);
        }

        this.preview.hidden = true;
        this.card.hidden = false;

        this.closeButton.focus();
    }

    reset() {
        clearTimeout(this.animationTimer);

        this.animationTimer = null;
        this.isOpening = false;

        this.image.classList.remove('is-opening');

        this.unwrapButton.disabled = false;

        this.preview.hidden = false;
        this.card.hidden = true;

        this.currentGift = null;
        this.onOpened = null;
    }
}
