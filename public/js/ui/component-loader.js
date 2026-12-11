
class ComponentLoader {
    static async load(target, componentName) {
        const container = typeof target === 'string'
            ? document.querySelector(target)
            : target;

        if (!container) {
            throw new Error(
                'ComponentLoader: target not found'
            );
        }

        if (!/^[a-z0-9-]+$/.test(componentName)) {
            throw new Error('Invalid component name');
        }

        const response = await fetch(
            `/components/${componentName}.html`
        );

        if (!response.ok) {
            throw new Error(
                `Component loading failed: ${componentName}`
            );
        }

        const html = await response.text();

        container.innerHTML = html;

        return container;
    }
}
