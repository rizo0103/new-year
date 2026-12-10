
class GiftPyramid {
    constructor(container) {
        this.container = container;
        this.gifts = [];

        this.resizeObserver = new ResizeObserver(() => {
            this.updateLayout();
        });

        this.resizeObserver.observe(this.container);
        this.giftOpening = new GiftOpening();
    }
    setGifts(gifts) {
        this.gifts = gifts;
        this.render();
    }

    calculateRows() {
        let remaining = this.gifts.length;

        if (!remaining) return [];

        const rows = [];

        while (remaining > 0) {
            const size = Math.min(
                remaining,
                Math.floor(
                    (Math.sqrt(8 * remaining + 1) - 1) / 2
                )
            );

            rows.push(size);
            remaining -= size;
        }

        return rows;
    } createGift(gift) {
        const element = document.createElement('button');

        element.className = 'gift';

        element.type = 'button';

        element.dataset.id = gift.id;
        element.dataset.style = gift.style;

        element.setAttribute(
            'aria-label',
            gift.opened
                ? 'Просмотреть поздравление'
                : 'Открыть новый подарок'
        );

        if (!gift.opened) {
            element.classList.add('gift--unopened');
        }

        const image = document.createElement('img');

        image.src = `/assets/gifts/${gift.style}.webp`;
        image.alt = '';
        image.draggable = false;

        element.appendChild(image);

        element.addEventListener('click', () => {
            this.openGift(gift);
        });

        return element;
    }


    render() {
        this.container.replaceChildren();

        const rows = this.calculateRows();

        if (rows.length === 0) {
            const empty = document.createElement('p');

            empty.className = 'pyramid-empty';
            empty.textContent =
                'Здесь появятся твои новогодние подарки';

            this.container.appendChild(empty);

            this.updateCounter();

            return;
        }

        let giftIndex = 0;

        rows.forEach((size, rowIndex) => {
            const row = document.createElement('div');

            row.className = 'gift-row';

            row.style.zIndex =
                rows.length - rowIndex;

            for (let i = 0; i < size; i++) {
                const gift = this.gifts[giftIndex++];

                row.appendChild(
                    this.createGift(gift)
                );
            }

            this.container.appendChild(row);
        });

        this.updateLayout();
        this.updateCounter();
    }


    openGift(gift) {
        this.giftOpening.show(gift, (openedGift) => {
            const element = Array.from(
                this.container.querySelectorAll('.gift')
            ).find(
                element => element.dataset.id ===
                    String(openedGift.id)
            );

            if (element) {
                element.classList.remove(
                    'gift--unopened'
                );

                element.setAttribute(
                    'aria-label',
                    'Просмотреть поздравление'
                );
            }

            this.updateCounter();
        });
    }

    addGift(gift) {
        this.gifts.push(gift);
        this.render();
    }

    updateLayout() {
        const rows = this.calculateRows();

        const columns = Math.max(1, ...rows);
        const levels = Math.max(1, rows.length);

        const availableWidth =
            this.container.clientWidth;

        const availableHeight =
            Math.max(
                240,
                Math.min(480, window.innerHeight * 0.55)
            );

        const widthLimit =
            availableWidth / columns;

        const heightLimit =
            availableHeight /
            (1 + (levels - 1) * 0.7);

        const giftSize = Math.min(
            150,
            widthLimit,
            heightLimit
        );

        this.container.style.setProperty(
            '--gift-size',
            `${giftSize}px`
        );

        this.container.style.setProperty(
            '--columns',
            columns
        );
    }


    updateCounter() {
        const total = document.getElementById(
            'gift-count'
        );

        const unread = document.getElementById(
            'gift-unopened-count'
        );

        const unopened = this.gifts.filter(
            gift => !gift.opened
        ).length;

        if (total) {
            total.textContent =
                `Подарков: ${this.gifts.length}`;
        }

        if (unread) {
            unread.textContent =
                `Не открыто: ${unopened}`;

            unread.hidden = unopened === 0;
        }
    }

}
