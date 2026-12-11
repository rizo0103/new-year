
class UITabs {
    constructor(container, config = {}) {
        this.container = typeof container === 'string'
            ? document.querySelector(container)
            : container;

        if (!this.container) {
            throw new Error('UITabs: container not found');
        }

        this.tabs = Array.from(
            this.container.querySelectorAll('[data-tab]')
        );

        this.config = {
            onChange: null,
            ...config
        };

        this.value = null;

        this.init();
    }

    init() {
        this.container.setAttribute('role', 'tablist');

        this.tabs.forEach(tab => {
            tab.setAttribute('role', 'tab');

            tab.addEventListener('click', () => {
                this.select(tab.dataset.tab);
            });

            tab.addEventListener('keydown', event => {
                this.handleKeyboard(event, tab);
            });
        });

        const initial = this.tabs.find(tab =>
            tab.getAttribute('aria-selected') === 'true'
        ) || this.tabs[0];

        if (initial) {
            this.select(initial.dataset.tab, false);
        }
    }

    select(value, notify = true) {
        const selected = this.tabs.find(
            tab => tab.dataset.tab === value
        );

        if (!selected) return;

        this.value = value;

        this.tabs.forEach(tab => {
            const active = tab === selected;

            tab.setAttribute(
                'aria-selected',
                String(active)
            );

            tab.tabIndex = active ? 0 : -1;

            const panelId =
                tab.getAttribute('aria-controls');

            const panel = panelId
                ? document.getElementById(panelId)
                : null;

            if (panel) {
                const panelIsActive = this.tabs.some(item =>
                    item.dataset.tab === value &&
                    item.getAttribute('aria-controls') === panelId
                );

                panel.hidden = !panelIsActive;
            }
        });

        if (
            notify &&
            typeof this.config.onChange === 'function'
        ) {
            this.config.onChange(value);
        }
    }

    handleKeyboard(event, tab) {
        const keys = [
            'ArrowLeft',
            'ArrowRight',
            'Home',
            'End'
        ];

        if (!keys.includes(event.key)) return;

        event.preventDefault();

        const current = this.tabs.indexOf(tab);
        const length = this.tabs.length;

        let next = current;

        switch (event.key) {
            case 'ArrowRight':
                next = (current + 1) % length;
                break;

            case 'ArrowLeft':
                next = (current - 1 + length) % length;
                break;

            case 'Home':
                next = 0;
                break;

            case 'End':
                next = length - 1;
                break;
        }

        this.select(this.tabs[next].dataset.tab);
        this.tabs[next].focus();
    }
}
