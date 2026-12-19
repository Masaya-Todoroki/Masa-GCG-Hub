// SITE SETTINGS — paths relative to the published site, including project subfolders.
window.GCGSite = (() => {
    const pages = {
        home: 'index.html', streams: 'streams.html', pairCreator: 'GCGPairCreator.html',
        admin: 'admin.html', deck: 'DeckBuilder/'
    };
    const holdMs = 3000;
    const statusMs = 3500;

    const base = new URL('../', document.currentScript.src);
    const url = path => new URL(path, base).href;
    const page = key => url(pages[key]);
    // Keep the HTML href as a working fallback while the document loads.
    document.addEventListener('DOMContentLoaded', () => {
        for (const link of document.querySelectorAll('a[data-gcg-page]')) {
            link.href = page(link.dataset.gcgPage) + link.hash;
        }
    });
    return {url, page, holdMs, statusMs};
})();
