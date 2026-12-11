
class ProfilePage {
    constructor() {
        this.form =
            document.getElementById('profile-form');

        // Mock data for frontend development.

        this.user = {
            id: 6,
            name: 'Мухаммадризо',
            username: 'username',
            avatar: null,
            discoverable: false,

            stats: {
                received: 15,
                sent: 6
            }
        };

        this.elements = {
            avatar: document.getElementById(
                'profile-avatar'
            ),

            displayName: document.getElementById(
                'profile-display-name'
            ),

            displayUsername: document.getElementById(
                'profile-display-username'
            ),

            name: document.getElementById(
                'profile-name'
            ),

            username: document.getElementById(
                'profile-username'
            ),

            discoverable: document.getElementById(
                'profile-discoverable'
            ),

            received: document.getElementById(
                'received-total'
            ),

            sent: document.getElementById(
                'sent-total'
            ),

            status: document.getElementById(
                'profile-status'
            ),

            logout: document.getElementById(
                'logout-button'
            )
        };

        this.init();
    }

    init() {
        this.render();
        this.bindEvents();
    }

    render() {
        this.elements.avatar.replaceChildren(
            UIAvatar.create(this.user, 'xl')
        );

        this.elements.displayName.textContent =
            this.user.name;

        this.elements.displayUsername.textContent =
            `@${this.user.username}`;

        this.elements.name.value =
            this.user.name;

        this.elements.username.value =
            this.user.username;

        this.elements.discoverable.checked =
            this.user.discoverable;

        this.elements.received.textContent =
            this.user.stats.received;

        this.elements.sent.textContent =
            this.user.stats.sent;
    }

    getProfileData() {
        return {
            name: this.elements.name.value.trim(),

            discoverable:
                this.elements.discoverable.checked
        };
    }

    save() {
        const data = this.getProfileData();

        if (
            data.name.length < 2 ||
            data.name.length > 50
        ) {
            this.elements.name.setAttribute(
                'aria-invalid',
                'true'
            );

            this.elements.status.textContent =
                'Имя должно содержать от 2 до 50 символов.';

            this.elements.name.focus();

            return;
        }

        this.user = {
            ...this.user,
            ...data
        };

        this.render();

        this.elements.status.textContent =
            'Профиль обновлён в тестовом режиме. ' +
            'Сохранение на сервер пока не подключено.';
    }

    logout() {
        this.elements.status.textContent =
            'Серверные сессии пока не подключены. ' +
            'Это предварительная версия профиля.';
    }

    bindEvents() {
        this.form.addEventListener(
            'submit',
            event => {
                event.preventDefault();

                this.save();
            }
        );

        this.form.addEventListener(
            'reset',
            event => {
                event.preventDefault();

                this.render();

                this.elements.status.textContent = '';
            }
        );

        this.form.addEventListener('input', event => {
            event.target.removeAttribute('aria-invalid');

            this.elements.status.textContent = '';
        });

        this.elements.logout.addEventListener(
            'click',
            () => this.logout()
        );
    }
}

document.addEventListener('DOMContentLoaded', () => {
    if (!document.getElementById('profile-form')) {
        return;
    }

    window.profilePage = new ProfilePage();
});
