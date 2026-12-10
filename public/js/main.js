
document.addEventListener('DOMContentLoaded', () => {
    const container = document.getElementById(
        'gift-pyramid'
    );

    if (!container) return;

    const pyramid = new GiftPyramid(container);

    const styles = [
        'cranberry',
        'evergreen',
        'ivory',
        'midnight',
        'burgundy',
        'kraft'
    ];

    const gifts = Array.from(
        { length: 10 },
        (_, index) => ({
            id: index + 1,
            style: styles[index % styles.length],
            opened: index % 3 === 0
        })
    );

    pyramid.setGifts(gifts);

    // Временно для тестирования через DevTools
    window.pyramid = pyramid;
});
