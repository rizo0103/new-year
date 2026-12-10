
class GiftPyramid {
    constructor(container) {
        this.container = container;
        this.gifts = [];
    }

    setGifts(gifts) {
        this.gifts = gifts;
        this.render();
    }

    calculateRows() {
        const count = this.gifts.length;

        let remaining = count;

        let capacity = Math.ceil(
            (Math.sqrt(8 * count + 1) - 1) / 2
        );

        const rows = [];

        while (remaining > 0) {
            const size = Math.min(
                capacity,
                remaining
            );

            rows.push(size);

            remaining -= size;
            capacity--;
        }

        return rows;
    }

    createGift(gift) {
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

        this.container.style.setProperty(
            '--columns',
            rows[0] || 1
        );

        let giftIndex = 0;

        rows.forEach((size) => {
            const row = document.createElement('div');

            row.className = 'gift-row';

            for (let i = 0; i < size; i++) {
                const gift = this.gifts[giftIndex++];

                row.appendChild(
                    this.createGift(gift)
                );
            }

            this.container.appendChild(row);
        });
    }

    openGift(gift) {
        console.log('Selected gift:', gift);
    }

    addGift(gift) {
        this.gifts.push(gift);
        this.render();
    }
}
