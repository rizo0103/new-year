
class UISelect {
    static icons = {
        user: `
            <svg viewBox="0 0 24 24"
                 fill="none"
                 stroke="currentColor"
                 stroke-width="1.5"
                 class="ui-select-leading"
                 aria-hidden="true">
                <circle cx="12" cy="8" r="3.5"/>
                <path d="M4 21v-2a8 8 0 0 1 16 0v2"/>
            </svg>
        `,

        arrow: `
            <svg viewBox="0 0 24 24"
                 fill="none"
                 stroke="currentColor"
                 stroke-width="1.5"
                 stroke-linecap="round"
                 stroke-linejoin="round"
                 class="ui-select-arrow"
                 aria-hidden="true">
                <path d="m6 9 6 6 6-6"/>
            </svg>
        `,

        search: `
            <svg viewBox="0 0 24 24"
                 fill="none"
                 stroke="currentColor"
                 stroke-width="1.5"
                 aria-hidden="true">
                <circle cx="10.5" cy="10.5" r="6.5"/>
                <path d="m16 16 5 5"/>
            </svg>
        `,

        check: `
            <svg viewBox="0 0 24 24"
                 fill="none"
                 stroke="currentColor"
                 stroke-width="1.7"
                 stroke-linecap="round"
                 stroke-linejoin="round"
                 class="ui-select-check"
                 aria-hidden="true">
                <path d="m5 12 4 4L19 6"/>
            </svg>
        `
    };

    constructor(element, config = {}) {
        this.native = typeof element === 'string'
            ? document.querySelector(element)
            : element;

        if (!this.native) {
            throw new Error('UISelect: element not found');
        }

        this.config = {
            searchable: true,
            avatars: false,
            icon: null,
            placeholder: 'Выбери значение',
            searchPlaceholder: 'Поиск...',
            ...config
        };

        this.isOpen = false;

        this.build();
        this.bindEvents();
        this.sync();
    }

    build() {
        this.wrapper = document.createElement('div');
        this.wrapper.className = 'ui-select';

        this.native.before(this.wrapper);

        this.wrapper.appendChild(this.native);

        this.native.classList.add('ui-select-native');
        this.native.tabIndex = -1;

        this.trigger = document.createElement('button');
        this.trigger.type = 'button';
        this.trigger.className = 'ui-select-trigger';

        this.trigger.setAttribute('aria-haspopup', 'listbox');
        this.trigger.setAttribute('aria-expanded', 'false');

        const listId =
            `${this.native.id}-ui-options`;

        this.trigger.setAttribute('aria-controls', listId);

        if (this.native.labels?.length) {
            this.trigger.setAttribute(
                'aria-label',
                this.native.labels[0].textContent.trim()
            );
        }

        this.trigger.innerHTML = `
            ${UISelect.icons[this.config.icon] || ''}
            <span class="ui-select-value"></span>
            ${UISelect.icons.arrow}
        `;

        this.valueElement = this.trigger.querySelector(
            '.ui-select-value'
        );

        this.dropdown = document.createElement('div');

        this.dropdown.className = 'ui-select-dropdown';
        this.dropdown.hidden = true;

        if (this.config.searchable) {
            this.createSearch();
        }

        this.optionsContainer =
            document.createElement('div');

        this.optionsContainer.className =
            'ui-select-options';

        this.optionsContainer.id = listId;

        this.optionsContainer.setAttribute(
            'role',
            'listbox'
        );

        this.optionsContainer.setAttribute(
            'aria-label',
            'Доступные варианты'
        );

        this.dropdown.appendChild(
            this.optionsContainer
        );

        this.wrapper.append(
            this.trigger,
            this.dropdown
        );
    }

    createSearch() {
        const wrapper = document.createElement('div');

        wrapper.className = 'ui-select-search-wrapper';
        wrapper.innerHTML = UISelect.icons.search;

        this.search = document.createElement('input');

        this.search.type = 'search';
        this.search.className = 'ui-select-search';
        this.search.autocomplete = 'off';

        this.search.placeholder =
            this.config.searchPlaceholder;

        this.search.setAttribute(
            'aria-label',
            this.config.searchPlaceholder
        );

        wrapper.appendChild(this.search);

        this.dropdown.appendChild(wrapper);

        this.search.addEventListener('input', () => {
            this.renderOptions(this.search.value);
        });
    }

    getOptions() {
        return Array.from(this.native.options)
            .filter(option => {
                return option.value !== ''
                    && !option.disabled
                    && !option.hidden;
            });
    }

    renderOptions(query = '') {
        const normalizedQuery =
            query.trim().toLocaleLowerCase();

        const options = this.getOptions()
            .filter(option => {
                return option.textContent
                    .toLocaleLowerCase()
                    .includes(normalizedQuery);
            });

        this.optionsContainer.replaceChildren();

        if (!options.length) {
            const empty = document.createElement('p');

            empty.className = 'ui-select-empty';
            empty.textContent = 'Ничего не найдено';

            this.optionsContainer.appendChild(empty);

            return;
        }

        options.forEach(option => {
            const button =
                document.createElement('button');

            button.type = 'button';
            button.className = 'ui-select-option';

            button.setAttribute('role', 'option');

            const selected =
                option.value === this.native.value;

            button.setAttribute(
                'aria-selected',
                String(selected)
            );

            if (this.config.avatars) {
                const avatar =
                    document.createElement('span');

                avatar.className = 'ui-select-avatar';

                avatar.textContent =
                    option.textContent.trim()[0]
                        ?.toUpperCase() || '?';

                avatar.setAttribute('aria-hidden', 'true');

                button.appendChild(avatar);
            }

            const text = document.createElement('span');

            text.className = 'ui-select-option-text';
            text.textContent = option.textContent;

            button.appendChild(text);

            if (selected) {
                button.insertAdjacentHTML(
                    'beforeend',
                    UISelect.icons.check
                );
            }

            button.addEventListener('click', () => {
                this.select(option.value);
            });

            this.optionsContainer.appendChild(button);
        });
    }

    select(value) {
        if (this.native.disabled) return;

        this.native.value = value;

        this.native.dispatchEvent(
            new Event('input', {
                bubbles: true
            })
        );

        this.native.dispatchEvent(
            new Event('change', {
                bubbles: true
            })
        );

        this.sync();
        this.close(true);
    }

    sync() {
        const option = this.native.selectedOptions[0];

        const hasValue =
            Boolean(option && option.value);

        this.valueElement.textContent = hasValue
            ? option.textContent
            : this.config.placeholder;

        this.valueElement.classList.toggle(
            'is-placeholder',
            !hasValue
        );

        this.trigger.disabled = this.native.disabled;

        if (this.native.disabled) {
            this.close();
        }

        if (this.isOpen) {
            this.renderOptions(
                this.search?.value || ''
            );
        }
    }

    open() {
        if (this.native.disabled || this.isOpen) {
            return;
        }

        this.isOpen = true;

        this.wrapper.classList.add('is-open');

        this.trigger.setAttribute(
            'aria-expanded',
            'true'
        );

        if (this.search) {
            this.search.value = '';
        }

        this.renderOptions();

        this.dropdown.hidden = false;

        const rect =
            this.trigger.getBoundingClientRect();

        const spaceBelow =
            window.innerHeight - rect.bottom;

        this.wrapper.classList.toggle(
            'opens-up',
            spaceBelow < this.dropdown.offsetHeight
            && rect.top > spaceBelow
        );

        if (this.search) {
            this.search.focus();
        } else {
            this.optionsContainer
                .querySelector('.ui-select-option')
                ?.focus();
        }
    }

    close(restoreFocus = false) {
        this.isOpen = false;

        this.wrapper.classList.remove(
            'is-open',
            'opens-up'
        );

        this.dropdown.hidden = true;

        this.trigger.setAttribute(
            'aria-expanded',
            'false'
        );

        if (restoreFocus) {
            this.trigger.focus();
        }
    }

    handleKeyboard(event) {
        if (event.key === 'Escape' && this.isOpen) {
            event.preventDefault();
            event.stopPropagation();

            this.close(true);

            return;
        }

        if (!['ArrowDown', 'ArrowUp'].includes(event.key)) {
            return;
        }

        event.preventDefault();

        if (!this.isOpen) {
            this.open();
            return;
        }

        const options = Array.from(
            this.optionsContainer.querySelectorAll(
                '.ui-select-option'
            )
        );

        if (!options.length) return;

        const current = options.indexOf(
            document.activeElement
        );

        const direction =
            event.key === 'ArrowDown' ? 1 : -1;

        const next = current === -1
            ? direction === 1 ? 0 : options.length - 1
            : (current + direction + options.length)
            % options.length;

        options[next].focus();
    }

    bindEvents() {
        this.trigger.addEventListener('click', () => {
            this.isOpen
                ? this.close(true)
                : this.open();
        });

        this.wrapper.addEventListener(
            'keydown',
            event => this.handleKeyboard(event)
        );

        this.native.addEventListener(
            'change',
            () => this.sync()
        );

        document.addEventListener('pointerdown', event => {
            if (!this.wrapper.contains(event.target)) {
                this.close();
            }
        });

        this.wrapper.addEventListener('focusout', () => {
            requestAnimationFrame(() => {
                if (!this.wrapper.contains(
                    document.activeElement
                )) {
                    this.close();
                }
            });
        });

        this.native.addEventListener('invalid', event => {
            event.preventDefault();

            this.open();
        });

        this.native.form?.addEventListener('reset', () => {
            requestAnimationFrame(() => {
                this.close();
                this.sync();
            });
        });

        // Обновление при изменении исходного select

        this.observer = new MutationObserver(() => {
            this.sync();
        });

        this.observer.observe(this.native, {
            childList: true,
            subtree: true,
            attributes: true
        });

        this.native.labels?.[0]?.addEventListener(
            'click',
            event => {
                event.preventDefault();

                this.trigger.focus();
            }
        );
    }
}
