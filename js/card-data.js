// DATA SETTINGS — paths relative to the site root.
window.GCGData = (() => {
    const paths = {
        cards: 'DeckBuilder/Data', sets: 'data/sets.csv', pairings: 'data', pricing: 'AAPricing.csv',
        avatars: 'data/Avatars.csv', emojis: 'custom-emojis.json'
    };
    const categories = ['Pilots', 'Units'];
    const validAvatar = /^[a-z0-9_ ()-]+$/i;
    const url = GCGSite.url;
    const json = set => url(paths.cards+'/'+set+'.json');
    const pairings = set => url(paths.pairings+'/'+set+'Pairings.csv');
    // Share simultaneous requests. Later refreshes must see updated files.
    const pending = new Map();
    async function loadCards(set, options = {}) {
        const src = json(set);
        const key = src+'|'+(options.cache || 'default');
        if (!options.signal && pending.has(key)) return pending.get(key);
        const request = (async () => {
            const response = await fetch(src, options);
            if (!response.ok) throw Error('Could not load '+src+' (HTTP '+response.status+')');
            const data = await response.json();
            const cards = Array.isArray(data) ? data : data?.cards;
            if (!Array.isArray(cards)) throw Error(src+' must contain a cards array.');
            return cards;
        })();
        if (options.signal) return request;
        pending.set(key, request);
        try { return await request; } finally { pending.delete(key); }
    }
    function avatarUrl(id) {
        const [category, file] = (id || '').split('/');
        if (!categories.includes(category) || !validAvatar.test(file || '')) return '';
        return GCGImages.roots.avatars+'/'+category+'/'+encodeURIComponent(file);
    }
    async function avatars() {
        const response = await fetch(url(paths.avatars), {cache:'no-cache'});
        if (!response.ok) throw Error('HTTP '+response.status);
        const lines = (await response.text()).replace(/^\uFEFF/, '').trim().split(/\r?\n/);
        const headers = lines.shift().split(',').map(s => s.trim());
        const ids = [];
        for (const row of lines) {
            const cells = row.split(',');
            for (const category of categories) {
                const file = cells[headers.indexOf(category)]?.trim();
                if (file && validAvatar.test(file)) ids.push(category+'/'+file);
            }
        }
        return ids;
    }
    return {json, pairings, loadCards, avatars, avatarUrl, categories,
        pricing: url(paths.pairings + '/' + paths.pricing), sets: url(paths.sets), emojis: url(paths.emojis)};
})();
