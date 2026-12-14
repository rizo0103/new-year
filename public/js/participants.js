
class ParticipantsDirectory {
    static giftIcon = `
        <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.5"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
        >
            <rect x="3" y="8"
                  width="18" height="4" rx="1"/>

            <path d="M5 12v9h14v-9M12 8v13"/>

            <path d="M12 8H7.5a2.5 2.5 0 1 1 0-5
                     C11 3 12 8 12 8Z"/>

            <path d="M12 8h4.5a2.5 2.5 0 1 0 0-5
                     C13 3 12 8 12 8Z"/>
        </svg>
    `;

    constructor() {
        this.users = [];

        this.currentUserId = null;
        this.elements = {
            search: document.getElementById(
                'participant-search'
            ),

            clearSearch: document.getElementById(
                'clear-search'
            ),

            sort: document.getElementById(
                'participant-sort'
            ),

            list: document.getElementById(
                'participants-list'
            ),

            count: document.getElementById(
                'participants-count'
            ),

            empty: document.getElementById(
                'directory-empty'
            ),

            resetSearch: document.getElementById(
                'reset-search'
            )
        };

        this.collator = new Intl.Collator('ru', {
            sensitivity: 'base'
        });

        this.init();
    }

    init() {
        this.sortSelect = new UISelect(
            this.elements.sort,
            {
                searchable: false,
                avatars: false,
                placeholder: 'Сортировка'
            }
        );

        this.bindEvents();
        this.render();
    }

    normalize(value) {
        return String(value || '')
            .trim()
            .toLocaleLowerCase()
            .replace(/ё/g, 'е');
    }

    getFilteredUsers() {
        const query = this.normalize(
            this.elements.search.value
        ).replace(/^@/, '');

        const users = this.users.filter(user => {
            if (user.id === this.currentUserId) {
                return false;
            }

            const name = this.normalize(user.name);

            const username = this.normalize(
                user.username
            );

            return name.includes(query) ||
                username.includes(query);
        });

        const sort = this.elements.sort.value;

        switch (sort) {
            case 'name-desc':
                users.sort((a, b) =>
                    this.collator.compare(
                        b.name,
                        a.name
                    )
                );
                break;

            case 'newest':
                users.sort((a, b) =>
                    new Date(b.createdAt) -
                    new Date(a.createdAt)
                );
                break;

            default:
                users.sort((a, b) =>
                    this.collator.compare(
                        a.name,
                        b.name
                    )
                );
        }

        return users;
    }

    createParticipant(user) {
        const element = document.createElement('article');

        element.className = 'participant';

        // Avatar

        const avatar = UIAvatar.create(
            user,
            'md'
        );

        // User information

        const info = document.createElement('div');

        info.className = 'participant-info';

        const name = document.createElement('h2');

        name.className = 'participant-name';
        name.textContent = user.name;

        info.appendChild(name);

        if (user.username) {
            const username =
                document.createElement('span');

            username.className =
                'participant-username';

            username.textContent =
                `@${user.username}`;

            info.appendChild(username);
        }

        // Send gift action

        const action = document.createElement('a');

        action.className =
            'button button-primary participant-action';

        const params = new URLSearchParams({
            recipient: String(user.id)
        });

        action.href = `/gifts/create?${params}`;

        action.setAttribute(
            'aria-label',
            `Отправить подарок: ${user.name}`
        );

        action.innerHTML =
            ParticipantsDirectory.giftIcon;

        const actionText = document.createElement('span');

        actionText.textContent = 'Поздравить';

        action.appendChild(actionText);

        element.append(
            avatar,
            info,
            action
        );

        return element;
    }

    render() {
        const users = this.getFilteredUsers();

        const fragment =
            document.createDocumentFragment();

        users.forEach(user => {
            fragment.appendChild(
                this.createParticipant(user)
            );
        });

        this.elements.list.replaceChildren(
            fragment
        );

        this.elements.empty.hidden =
            users.length !== 0;

        this.elements.count.textContent =
            `Участников: ${users.length}`;

        this.elements.clearSearch.hidden =
            !this.elements.search.value;
    }

    clearSearch() {
        this.elements.search.value = '';

        this.render();

        this.elements.search.focus();
    }

    setUsers(users) {
        if (!Array.isArray(users)) {
            throw new Error(
                'Некорректный список участников.'
            );
        }

        this.users = users;
        this.render();
    }
    bindEvents() {
        this.elements.search.addEventListener(
            'input',
            () => this.render()
        );

        this.elements.sort.addEventListener(
            'change',
            () => this.render()
        );

        this.elements.clearSearch.addEventListener(
            'click',
            () => this.clearSearch()
        );

        this.elements.resetSearch.addEventListener(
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


    async loadUsers() {
        try {
            const currentUser =
                await Session.requireAuth();

            if (!currentUser) return;

            this.currentUserId =
                currentUser.id;

            const { users } =
                await API.get('/users');

            this.setUsers(users);

        } catch (error) {
            if (error.status === 401) {
                window.location.replace('/login');

                return;
            }

            this.setUsers([]);

            throw error;
        }
    }

}

document.addEventListener('DOMContentLoaded', async () => {
    const status =
        document.getElementById(
            'participants-status'
        );

    try {
        if (status) {
            status.textContent =
                'Загрузка участников...';
        }

        const directory =
            new ParticipantsDirectory();

        window.participantsDirectory =
            directory;

        await directory.loadUsers();

        if (status) {
            status.textContent = '';
        }

    } catch (error) {
        console.error(
            '[ParticipantsDirectory]',
            error
        );

        if (status) {
            status.textContent =
                'Не удалось загрузить участников. ' +
                error.message;
        }
    }
}
);
