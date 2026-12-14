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

            const [received, publicGifts] = await Promise.all([
                API.get('/gifts/received'),
                API.get('/gifts/public')
            ]);

            const gifts = [...received.gifts, ...publicGifts.gifts];

            gifts.sort((a, b) =>
                new Date(b.createdAt) - new Date(a.createdAt) ||
                b.id - a.id
            );

            pyramid.setGifts(gifts);

        } catch (error) {
            console.error(
                '[Homepage]',
                error.code || error.name
            );
        }
    }
);
