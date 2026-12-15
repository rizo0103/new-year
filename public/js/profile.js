class ProfilePage {
    constructor(user) {
        this.form = document.getElementById('profile-form');

        this.user = user;
        this.isSaving = false;

        this.elements = {
            avatar: document.getElementById('profile-avatar'),
            displayName: document.getElementById('profile-display-name'),
            displayUsername: document.getElementById('profile-display-username'),
            name: document.getElementById('profile-name'),
            username: document.getElementById('profile-username'),
            discoverable: document.getElementById('profile-discoverable'),
            received: document.getElementById('received-total'),
            sent: document.getElementById('sent-total'),
            status: document.getElementById('profile-status'),
            logout: document.getElementById('logout-button')
        };

        this.init();
    }

    init() {
        this.render();
        this.bindEvents();
    }

    render() {
        document.getElementById('profile-admin-link').hidden = this.user.role !== 'admin';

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

    async save() {
        if (this.isSaving) return;

        const data = this.getProfileData();

        const name = data.name.trim();

        if (name.length < 2 || name.length > 50) {
            this.elements.status.textContent =
                'Имя должно содержать от 2 до 50 символов.';

            return;
        }

        const submitButton =
            this.form.querySelector('[type="submit"]');

        const originalText =
            submitButton.textContent;

        this.isSaving = true;

        submitButton.disabled = true;

        submitButton.textContent =
            'Сохранение...';

        this.elements.status.textContent = '';

        try {
            const { user } = await API.patch(
                '/users/me',
                {
                    name,
                    discoverable: data.discoverable
                }
            );

            this.user = user;

            Session.setUser(user);

            this.render();

            this.elements.status.textContent =
                'Изменения успешно сохранены.';

        } catch (error) {
            if (error.status === 401) {
                window.location.replace('/login');

                return;
            }

            this.elements.status.textContent =
                error.message;

        } finally {
            this.isSaving = false;

            submitButton.disabled = false;

            submitButton.textContent =
                originalText;
        }
    }

    async logout() {
        const { logout } = this.elements;
        const status = document.getElementById('logout-status');
        if (logout.disabled) return;

        logout.disabled = true;
        status.textContent = 'Выходим из аккаунта…';

        try {
            await API.post('/auth/logout');
            Session.setUser(null);
            window.location.replace('/login');
        } catch (error) {
            status.textContent = error.message;
            logout.disabled = false;
        }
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


document.addEventListener(
    'DOMContentLoaded',

    async () => {
        const form =
            document.getElementById('profile-form');

        if (!form) return;

        try {
            const sessionUser =
                await Session.requireAuth();

            if (!sessionUser) return;

            const { user } =
                await API.get('/users/me');

            window.profilePage =
                new ProfilePage(user);

        } catch (error) {
            if (error.status === 401) {
                window.location.replace('/login');

                return;
            }

            document.getElementById(
                'profile-status'
            ).textContent = error.message;
        }
    }
);
