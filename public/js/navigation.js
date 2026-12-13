
document.addEventListener(
    'DOMContentLoaded',

    async () => {
        const accountLink =
            document.getElementById('nav-account');

        if (!accountLink) return;

        function renderAccount(user) {
            if (user) {
                accountLink.href = '/profile';

                accountLink.textContent =
                    user.name;
            } else {
                accountLink.href = '/login';

                accountLink.textContent =
                    'Войти';
            }
        }

        document.addEventListener(
            'session:updated',
            event => {
                renderAccount(event.detail);
            }
        );

        try {
            const user =
                await Session.initialize();

            renderAccount(user);

        } catch (error) {
            console.error(
                '[Navigation]',
                error.code || error.name
            );
        }
    }
);
