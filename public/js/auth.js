
class AuthPage {
    constructor(form) {
        this.form = form;

        this.mode =
            form.id === 'register-form'
                ? 'register'
                : 'login';

        this.status =
            document.getElementById('auth-status');

        this.submitButton =
            form.querySelector('[type="submit"]');

        this.isSubmitting = false;

        this.defaultButtonText =
            this.submitButton.textContent.trim();

        this.init();
    }

    init() {
        UIPassword.initAll();

        this.form.noValidate = true;

        this.bindEvents();
    }

    getField(name) {
        return this.form.elements.namedItem(name);
    }

    showStatus(message, type = '') {
        this.status.textContent = message;

        this.status.classList.remove(
            'is-error',
            'is-success'
        );

        if (type) {
            this.status.classList.add(`is-${type}`);
        }
    }

    clearErrors() {
        this.form.querySelectorAll(
            '[aria-invalid="true"]'
        ).forEach(element => {
            element.removeAttribute('aria-invalid');
            element.removeAttribute('aria-errormessage');
        });

        this.showStatus('');
    }

    showError(field, message) {
        if (field) {
            field.setAttribute(
                'aria-invalid',
                'true'
            );

            field.setAttribute(
                'aria-errormessage',
                'auth-status'
            );

            field.focus();
        }

        this.showStatus(message, 'error');

        return false;
    }

    validate() {
        this.clearErrors();

        const username =
            this.getField('username');

        const password =
            this.getField('password');

        const passwordLength =
            Array.from(password.value).length;

        if (this.mode === 'register') {
            const name = this.getField('name');

            if (
                name.value.trim().length < 2 ||
                name.value.trim().length > 50
            ) {
                return this.showError(
                    name,
                    'Имя должно содержать от 2 до 50 символов.'
                );
            }
        }

        if (
            !/^[a-zA-Z0-9_]{3,24}$/.test(
                username.value.trim()
            )
        ) {
            return this.showError(
                username,
                'Username должен содержать от 3 до 24 латинских букв, цифр или знаков _.'
            );
        }

        if (!password.value) {
            return this.showError(
                password,
                'Введи пароль.'
            );
        }

        if (passwordLength > 128) {
            return this.showError(
                password,
                'Пароль не должен превышать 128 символов.'
            );
        }

        if (this.mode === 'register') {
            const confirmPassword =
                this.getField('confirmPassword');

            if (passwordLength < 15) {
                return this.showError(
                    password,
                    'Пароль должен содержать не менее 15 символов.'
                );
            }

            if (
                password.value !== confirmPassword.value
            ) {
                return this.showError(
                    confirmPassword,
                    'Пароли не совпадают.'
                );
            }
        }

        return true;
    }

    setLoading(loading) {
        this.isSubmitting = loading;

        this.submitButton.disabled = loading;

        this.form.setAttribute(
            'aria-busy',
            String(loading)
        );

        this.submitButton.textContent = loading
            ? this.mode === 'register'
                ? 'Создаём аккаунт...'
                : 'Входим...'
            : this.defaultButtonText;
    }

    async submit() {
        if (this.isSubmitting) return;

        if (!this.validate()) return;

        const payload = {
            username: this.getField('username')
                .value.trim().toLowerCase(),

            password: this.getField('password').value
        };

        if (this.mode === 'register') {
            payload.name =
                this.getField('name').value.trim();

            payload.discoverable =
                this.getField('discoverable')?.checked
                === true;
        }

        const endpoint =
            this.mode === 'register'
                ? '/auth/register'
                : '/auth/login';

        this.setLoading(true);

        try {
            await API.post(endpoint, payload);

            this.form.reset();

            this.showStatus(
                this.mode === 'register'
                    ? 'Аккаунт успешно создан!'
                    : 'Ты успешно вошёл!',
                'success'
            );

            window.location.replace('/');

        } catch (error) {
            this.showStatus(
                error.message ||
                'Не удалось выполнить запрос.',
                'error'
            );

        } finally {
            this.setLoading(false);
        }
    }

    bindEvents() {
        this.form.addEventListener(
            'submit',
            event => {
                event.preventDefault();

                this.submit();
            }
        );

        this.form.addEventListener(
            'input',
            event => {
                event.target.removeAttribute(
                    'aria-invalid'
                );

                event.target.removeAttribute(
                    'aria-errormessage'
                );

                if (!this.isSubmitting) {
                    this.showStatus('');
                }
            }
        );
    }
}

document.addEventListener(
    'DOMContentLoaded',
    () => {
        const form =
            document.getElementById('login-form') ||
            document.getElementById('register-form');

        if (!form) return;

        new AuthPage(form);
    }
);
