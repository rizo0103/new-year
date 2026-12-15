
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
        this.report = document.getElementById('gift-report');
        this.reportForm = document.getElementById('gift-report-form');
        this.reportStatus = document.getElementById('gift-report-status');

        this.isOpening = false;
        this.animationTimer = null;

        this.bindEvents();
    }

    bindEvents() {
        this.reportForm?.addEventListener('submit', event => {
            event.preventDefault();
            this.submitReport();
        });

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
        if (this.report) this.report.hidden = !gift.canReport;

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


    async unwrap() {
        if (this.isOpening || !this.currentGift) {
            return;
        }

        const gift = this.currentGift;

        this.isOpening = true;

        const button =
            document.getElementById('unwrap-gift');

        button.disabled = true;

        const originalText = button.textContent;

        button.textContent = 'Открываем...';

        try {
            const { gift: openedGift } =
                await API.post(
                    `/gifts/${gift.id}/open`
                );

            Object.assign(gift, openedGift);

            if (
                this.currentGift !== gift ||
                !document.getElementById('gift-dialog').open
            ) {
                return;
            }

            this.finishOpening();

        } catch (error) {
            button.textContent =
                'Повторить попытку';

            console.error(
                '[Gift Opening]',
                error.code || error.name
            );

        } finally {
            this.isOpening = false;
            button.disabled = false;

            if (button.textContent === 'Открываем...') {
                button.textContent = originalText;
            }
        }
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

        const editNotice = document.getElementById('greeting-admin-edit');
        if (editNotice) editNotice.hidden = !gift.editedByAdministration;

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

        if (this.reportForm) {
            this.reportForm.reset();
            this.reportForm.querySelector('[type="submit"]').disabled = false;
            this.reportForm.hidden = false;
            this.report.querySelector('details').open = false;
            this.report.hidden = true;
            this.reportStatus.textContent = '';
        }

        this.currentGift = null;
        this.onOpened = null;
    }

    async submitReport() {
        const button = this.reportForm.querySelector('[type="submit"]');
        const gift = this.currentGift;
        if (!gift?.canReport || button.disabled) return;
        const reason = this.reportForm.elements.reason.value.trim();
        if (!reason) {
            this.reportStatus.textContent = 'Укажи причину жалобы.';
            return;
        }

        button.disabled = true;
        this.reportStatus.textContent = 'Отправляем жалобу…';
        try {
            await API.post(`/gifts/${gift.id}/report`, { reason });
            if (this.currentGift !== gift || !this.dialog.open) return;
            this.reportForm.reset();
            this.reportForm.hidden = true;
            this.reportStatus.textContent = 'Жалоба отправлена.';
        } catch (error) {
            if (this.currentGift === gift && this.dialog.open) this.reportStatus.textContent = error.message;
        } finally {
            if (this.currentGift === gift) button.disabled = false;
        }
    }
}
