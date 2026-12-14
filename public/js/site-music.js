(() => {
    const preferenceKey = 'new-year-music-muted';
    let muted = false;

    try {
        muted = localStorage.getItem(preferenceKey) === 'true';
    } catch {
        // The control still works when storage is unavailable.
    }

    const audio = new Audio('/assets/audio/main.mp3');
    audio.loop = true;
    audio.preload = 'none';
    audio.volume = 0.25;

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'site-music-toggle';
    document.body.appendChild(button);

    function updateButton() {
        button.textContent = muted ? 'Включить звук' : 'Выключить звук';
    }

    function listenForInteraction(listen) {
        const method = listen ? 'addEventListener' : 'removeEventListener';
        document[method]('click', resumeOnInteraction, true);
        document[method]('keydown', resumeOnInteraction, true);
    }

    function resumeOnInteraction(event) {
        if (!button.contains(event.target)) play();
    }

    async function play() {
        if (muted) return;

        try {
            await audio.play();
            listenForInteraction(false);
        } catch (error) {
            if (!muted && error.name === 'NotAllowedError') {
                listenForInteraction(true);
            }
        }
    }

    button.addEventListener('click', () => {
        muted = !muted;

        try {
            localStorage.setItem(preferenceKey, String(muted));
        } catch {
            // Keep the current choice for this page.
        }

        updateButton();

        if (muted) {
            audio.pause();
            listenForInteraction(false);
        } else {
            play();
        }
    });

    updateButton();
    play();
})();
