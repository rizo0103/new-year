
(() => {
    const canvas = document.getElementById(
        'snow-canvas'
    );

    if (!canvas) return;

    const reducedMotion = window.matchMedia(
        '(prefers-reduced-motion: reduce)'
    );

    if (reducedMotion.matches) return;

    const ctx = canvas.getContext('2d');

    let width;
    let height;
    let particles = [];
    let animationId = null;
    let lastTime = 0;

    function createParticle(randomY = true) {
        return {
            x: Math.random() * width,
            y: randomY
                ? Math.random() * height
                : -5,

            radius: Math.random() * 1.8 + 0.5,
            speed: Math.random() * 30 + 12,
            opacity: Math.random() * 0.5 + 0.2,
            phase: Math.random() * Math.PI * 2,
            drift: Math.random() * 12 + 3
        };
    }

    function resize() {
        width = window.innerWidth;
        height = window.innerHeight;

        const dpr = Math.min(
            window.devicePixelRatio || 1,
            2
        );

        canvas.width = width * dpr;
        canvas.height = height * dpr;

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        const count = width < 768 ? 25 : 60;

        particles = Array.from(
            { length: count },
            () => createParticle()
        );
    }

    function animate(time) {
        const delta = Math.min(
            (time - (lastTime || time)) / 1000,
            0.05
        );

        lastTime = time;

        ctx.clearRect(0, 0, width, height);

        particles.forEach(particle => {
            particle.y += particle.speed * delta;

            particle.x +=
                Math.sin(time / 1500 + particle.phase)
                * particle.drift
                * delta;

            if (particle.y > height + 5) {
                Object.assign(
                    particle,
                    createParticle(false)
                );
            }

            if (particle.x > width + 5) {
                particle.x = -5;
            }

            if (particle.x < -5) {
                particle.x = width + 5;
            }

            ctx.beginPath();

            ctx.arc(
                particle.x,
                particle.y,
                particle.radius,
                0,
                Math.PI * 2
            );

            ctx.fillStyle =
                `rgba(245, 245, 255, ${particle.opacity})`;

            ctx.fill();
        });

        animationId = requestAnimationFrame(animate);
    }

    function start() {
        if (animationId !== null) return;

        if (document.hidden ||
            reducedMotion.matches) return;

        lastTime = 0;

        animationId =
            requestAnimationFrame(animate);
    }

    function stop() {
        if (animationId !== null) {
            cancelAnimationFrame(animationId);
            animationId = null;
        }

        ctx.clearRect(0, 0, width, height);
    }

    window.addEventListener('resize', resize);

    document.addEventListener(
        'visibilitychange',
        () => {
            document.hidden ? stop() : start();
        }
    );

    reducedMotion.addEventListener('change', () => {
        reducedMotion.matches ? stop() : start();
    });

    resize();
    start();
})();
