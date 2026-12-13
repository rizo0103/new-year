
class ApiError extends Error {
    constructor(message, status, code) {
        super(message);

        this.name = 'ApiError';
        this.status = status;
        this.code = code;
    }
}

class API {
    static csrfToken = null;
    static csrfRequest = null;

    static async getCsrfToken() {
        if (this.csrfToken) {
            return this.csrfToken;
        }

        if (!this.csrfRequest) {
            this.csrfRequest = this.request('/auth/csrf')
                .then(data => {
                    this.csrfToken = data.csrfToken;

                    return this.csrfToken;
                })
                .finally(() => {
                    this.csrfRequest = null;
                });
        }

        return this.csrfRequest;
    }

    static async request(endpoint, options = {}, retry = true) {
        if (
            !endpoint.startsWith('/') ||
            endpoint.startsWith('//')
        ) {
            throw new Error('Invalid API endpoint');
        }

        const method = (
            options.method || 'GET'
        ).toUpperCase();

        const isMutation = ![
            'GET',
            'HEAD',
            'OPTIONS'
        ].includes(method);

        const headers = new Headers(options.headers || {});

        headers.set('Accept', 'application/json');

        if (options.body !== undefined) {
            headers.set('Content-Type', 'application/json');
        }

        if (isMutation) {
            const csrfToken = await this.getCsrfToken();

            headers.set('X-CSRF-Token', csrfToken);
        }

        let response;

        try {
            response = await fetch(`/api${endpoint}`, {
                ...options,

                method,
                headers,

                credentials: 'same-origin',
                cache: 'no-store',

                body: options.body !== undefined
                    ? JSON.stringify(options.body)
                    : undefined
            });

        } catch {
            throw new ApiError(
                'Не удалось подключиться к серверу.',
                0,
                'NETWORK_ERROR'
            );
        }

        const result = await response.json()
            .catch(() => null);

        if (
            response.status === 403 &&
            result?.error?.code === 'INVALID_CSRF_TOKEN' &&
            retry
        ) {
            this.csrfToken = null;

            return this.request(endpoint, options, false);
        }

        if (!response.ok || !result?.success) {
            throw new ApiError(
                result?.error?.message ||
                'Не удалось выполнить запрос.',

                response.status,

                result?.error?.code ||
                'REQUEST_FAILED'
            );
        }

        if (result.data?.csrfToken) {
            this.csrfToken = result.data.csrfToken;
        }

        return result.data ?? null;
    }

    static get(endpoint) {
        return this.request(endpoint);
    }

    static post(endpoint, body) {
        return this.request(endpoint, {
            method: 'POST',
            body
        });
    }

    static patch(endpoint, body) {
        return this.request(endpoint, {
            method: 'PATCH',
            body
        });
    }

    static delete(endpoint) {
        return this.request(endpoint, {
            method: 'DELETE'
        });
    }
}

window.API = API;
window.ApiError = ApiError;
