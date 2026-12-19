// IMAGE SETTINGS — paths relative to the site root, without trailing slashes.
window.GCGImages = (() => {
    const folders = {
        cards: 'DeckBuilder/Cards', alternate: 'images', legacyCards: 'Cards',
        reveals: 'images', thumbnails: 'images/SetThumbnails', avatars: 'images/Avatars',
        branding: 'images/Branding', emoji: 'images/emojis', race: 'images/gundamrace-assets',
        store: 'images/store-promos', promos: 'images'
    };
    const tokens = 'Tokens';
    const icons = {
        logo: 'logo.png', favicon: 'favicon.png', game: 'GCG_Icon.webp',
        store: 'storepromoicon.png', resource: 'resourcepromoicon.png',
        bracket: 'bracketicon.png', pairings: 'aapairingsicon.png'
    };
    const cardBack = 'images/basic/Card_White.png';
    const emoji = {shining: 'ShiningFinger.webp', darkness: 'DarknessFinger.webp'};
    const formats = ['webp', 'png', 'jpg', 'jpeg', 'avif', 'gif'];
    const artworkFormats = formats.slice(0, 2);
    const revealSuffix = {Reveals: 'Reveal', AASP: '_AASPReveal'};

    const url = GCGSite.url;
    const roots = Object.fromEntries(Object.entries(folders).map(([key, value]) => [key, url(value)]));
    function artwork(id, kind = 'standard', legacy = false) {
        const set = /^T-\d+$/i.test(id) ? tokens : id.split('-')[0];
        if (kind === 'alt') return artworkFormats.map(ext => roots.alternate+'/'+set+'/'+id+'.'+ext);
        const paths = (root, ext) => [root+'/'+set+'/'+id+'.'+ext, root+'/'+id+'.'+ext];
        const list = artworkFormats.flatMap(ext => paths(roots.cards, ext));
        return legacy ? list.concat(paths(roots.legacyCards, formats[0])) : list;
    }
    const card = (id, kind) => artwork(id, kind)[0];
    const reveal = (set, feature) => roots.reveals+'/'+set+'/'+set+revealSuffix[feature]+'.'+formats[0];
    const thumbnail = set => roots.thumbnails+'/'+encodeURIComponent(set)+'.'+formats[0];
    const icon = name => roots.branding+'/'+icons[name];
    // Resolve static icons from the same paths as dynamic controls.
    document.documentElement.style.setProperty('--gcg-icon-image', 'url("'+icon('game')+'")');
    document.documentElement.style.setProperty('--gcg-fence-image', 'url("'+roots.race+'/Fence.webp")');
    document.addEventListener('DOMContentLoaded', () => {
        for (const el of document.querySelectorAll('[data-gcg-icon]')) {
            el[el.tagName === 'LINK' ? 'href' : 'src'] = icon(el.dataset.gcgIcon);
        }
        for (const el of document.querySelectorAll('[data-gcg-emoji]')) {
            el.src = roots.emoji+'/'+emoji[el.dataset.gcgEmoji];
        }
    });
    return {icon, emoji, roots, formats, artwork, card, reveal, thumbnail, cardBack: url(cardBack)};
})();
