document.addEventListener('DOMContentLoaded', async () => {
        try {
            await ComponentLoader.load(
                '#gift-dialog-mount',
                'gift-dialog'
            );

            const container =
                document.getElementById(
                    'gift-pyramid'
                );

            const pyramid =
                new GiftPyramid(container, []);

            window.pyramid = pyramid;

            const user =
                await Session.initialize();

            if (!user) {
                pyramid.setGifts([]);
                return;
            }

            const { gifts } =
                await API.get('/gifts/received');

            pyramid.setGifts(gifts);

        } catch (error) {
            console.error(
                '[Homepage]',
                error.code || error.name
            );
        }
    }
);
