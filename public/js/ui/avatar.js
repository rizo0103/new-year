
class UIAvatar {
    static colors = [
        '#485C77',
        '#75515A',
        '#435B4D',
        '#77654D',
        '#47536E',
        '#63516B'
    ];

    static getInitials(name) {
        return String(name || '')
            .trim()
            .split(/\s+/)
            .filter(Boolean)
            .slice(0, 2)
            .map(word => Array.from(word)[0].toUpperCase())
            .join('') || '?';
    }

    static getColor(value) {
        let hash = 0;

        for (const char of String(value)) {
            hash = (
                Math.imul(31, hash) +
                char.codePointAt(0)
            ) >>> 0;
        }

        return this.colors[
            hash % this.colors.length
        ];
    }

    static create(user, size = 'md') {
        const avatar = document.createElement('span');

        const sizes = ['sm', 'md', 'lg', 'xl'];

        const validSize = sizes.includes(size)
            ? size
            : 'md';

        avatar.className =
            `ui-avatar ui-avatar--${validSize}`;

        avatar.style.setProperty(
            '--avatar-background',
            this.getColor(user.id ?? user.name)
        );

        avatar.setAttribute('aria-hidden', 'true');

        const showInitials = () => {
            avatar.textContent =
                this.getInitials(user.name);
        };

        if (user.avatar) {
            const image = document.createElement('img');

            image.src = user.avatar;
            image.alt = '';

            image.loading = 'lazy';
            image.draggable = false;

            image.addEventListener(
                'error',
                showInitials,
                { once: true }
            );

            avatar.appendChild(image);
        } else {
            showInitials();
        }

        return avatar;
    }
}
