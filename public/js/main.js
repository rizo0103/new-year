
document.addEventListener('DOMContentLoaded', async () => {
    const container = document.getElementById(
        'gift-pyramid'
    );

    if (!container) return;

    try {
        await ComponentLoader.load(
            '#gift-dialog-mount',
            'gift-dialog'
        );
    } catch (error) {
        console.error(error);
        return;
    }

    const pyramid = new GiftPyramid(container);

    // Остальной существующий код main.js
    const styles = [
        'cranberry',
        'evergreen',
        'ivory',
        'midnight',
        'burgundy',
        'kraft'
    ];

    const senders = [
        'Александр',
        'Мадина',
        'Фарид',
        'Амина',
        'Даниил',
        'Тайный отправитель'
    ];

    const messages = [
        'Пусть новый год принесёт много радостных моментов, интересных открытий и новых возможностей!',

        'Желаю тебе здоровья, счастья и успехов во всех начинаниях. Пусть сбудутся самые заветные мечты!',

        'Пусть 2027 год станет годом удивительных событий, хороших новостей и прекрасных воспоминаний.'
    ];

    const gifts = Array.from(
        { length: 15 },
        (_, index) => ({
            id: index + 1,

            style: styles[index % styles.length],

            sender: senders[index % senders.length],

            title: 'С Новым годом!',

            message: messages[index % messages.length],

            opened: index % 3 === 0,

            createdAt: '2026-12-11T00:00:00+05:00'
        })
    );

    pyramid.setGifts(gifts);

    window.pyramid = pyramid;
});
