class Session {
    static user;
    static request = null;

    static async initialize() {
        if (this.user !== undefined) return this.user;

        if (!this.request) {
            this.request = API.get('/auth/me')
                .then(({ user }) => this.setUser(user))
                .catch(error => {
                    if (error.status === 401) return this.setUser(null);

                    throw error;
                })
                .finally(() => {
                    this.request = null;
                });
        }

        return this.request;
    }

    static async requireAuth() {
        const user = await this.initialize();

        if (!user) window.location.replace('/login');

        return user;
    }

    static setUser(user) {
        this.user = user;
        document.dispatchEvent(new CustomEvent('session:updated', {
            detail: user
        }));

        return user;
    }
}

window.Session = Session;
