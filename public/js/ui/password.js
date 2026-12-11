
class UIPassword {
    static icons = {
        lock: `
            <svg viewBox="0 0 24 24"
                 fill="none"
                 stroke="currentColor"
                 stroke-width="1.5"
                 stroke-linecap="round"
                 stroke-linejoin="round"
                 class="ui-password-icon"
                 aria-hidden="true">
                <rect x="5" y="10"
                      width="14" height="11" rx="2"/>
                <path d="M8 10V7a4 4 0 0 1 8 0v3"/>
                <path d="M12 14v3"/>
            </svg>
        `,

        eye: `
            <svg viewBox="0 0 24 24"
                 fill="none"
                 stroke="currentColor"
                 stroke-width="1.5"
                 stroke-linecap="round"
                 stroke-linejoin="round"
                 aria-hidden="true">
                <path d="M2 12s3.5-7 10-7
                         10 7 10 7-3.5 7-10 7
                         -10-7-10-7Z"/>
                <circle cx="12" cy="12" r="3"/>
            </svg>
        `,

        eyeOff: `
            <svg viewBox="0 0 24 24"
                 fill="none"
                 stroke="currentColor"
                 stroke-width="1.5"
                 stroke-linecap="round"
                 stroke-linejoin="round"
                 aria-hidden="true">
                <path d="m3 3 18 18"/>
                <path d="M10.6 10.6a2 2 0 0 0 2.8 2.8"/>
                <path d="M9.9 5.2A12 12 0 0 1 12 5
                         c6.5 0 10 7 10 7a15 15 0 0 1-3 3.8"/>
                <path d="M6.2 6.2C3.5 8.2 2 12 2 12
                         s3.5 7 10 7a11 11 0 0 0 5-1.2"/>
            </svg>
        `
    };

    constructor(input) {
        this.input = typeof input === 'string'
            ? document.querySelector(input)
            : input;

        if (!this.input) {
            throw new Error('UIPassword: input not found');
        }

        this.visible = false;

        this.build();
        this.bindEvents();
    }

    build() {
        this.wrapper = document.createElement('div');

        this.wrapper.className = 'ui-password';

        this.input.before(this.wrapper);

        this.wrapper.insertAdjacentHTML(
            'beforeend',
            UIPassword.icons.lock
        );

        this.input.classList.add('ui-input');

        this.toggleButton =
            document.createElement('button');

        this.toggleButton.type = 'button';

        this.toggleButton.className =
            'ui-password-toggle';

        this.wrapper.append(
            this.input,
            this.toggleButton
        );

        this.update();
    }

    update() {
        this.input.type =
            this.visible ? 'text' : 'password';

        this.toggleButton.innerHTML =
            this.visible
                ? UIPassword.icons.eyeOff
                : UIPassword.icons.eye;

        this.toggleButton.setAttribute(
            'aria-label',
            this.visible
                ? 'Скрыть пароль'
                : 'Показать пароль'
        );

        this.toggleButton.setAttribute(
            'aria-pressed',
            String(this.visible)
        );

        this.toggleButton.disabled =
            this.input.disabled;
    }

    toggle() {
        if (this.input.disabled) return;

        this.visible = !this.visible;

        this.update();
    }

    hide() {
        this.visible = false;
        this.update();
    }

    bindEvents() {
        this.toggleButton.addEventListener(
            'click',
            () => this.toggle()
        );

        this.input.form?.addEventListener(
            'reset',
            () => this.hide()
        );

        this.input.form?.addEventListener(
            'submit',
            () => this.hide()
        );

        this.observer = new MutationObserver(
            () => this.update()
        );

        this.observer.observe(this.input, {
            attributes: true,
            attributeFilter: ['disabled']
        });
    }

    static initAll() {
        document.querySelectorAll(
            '[data-ui-password]'
        ).forEach(input => {
            if (input.closest('.ui-password')) return;

            new UIPassword(input);
        });
    }
}
