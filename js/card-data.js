// DATA SETTINGS — paths relative to the site root.
window.GCGData = (() => {
    // DATA SETTINGS — switch to false to use the local GitHub Pages copies.
    const DATA_SETTINGS = {useR2: true};
    const paths = {
        cards: 'DeckBuilder/Data', sets: 'data/sets.csv', pairings: 'data', pricing: 'AAPricing.csv',
        avatars: 'data/Avatars.csv', emojis: 'custom-emojis.json'
    };
    // Enable R2 avatar discovery and delivery for Race and Streams.
    const avatarStorage = GCGImages.storage;
    const categories = ['Pilots', 'Units'];
    const validAvatar = /^[a-z0-9_ ()-]+$/i;
    const url = GCGSite.url;
    const dataUrl = (key, local) => DATA_SETTINGS.useR2
        ? GCGImages.storage.base + '/data/' + key
        : url(local);
    const json = set => dataUrl('cards/'+encodeURIComponent(set)+'.json', paths.cards+'/'+set+'.json');
    const pairings = set => dataUrl('pairings/'+encodeURIComponent(set)+'Pairings.csv', paths.pairings+'/'+set+'Pairings.csv');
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
    function avatarPath(id, root) {
        const [category, file, extra] = (id || '').split('/');
        if (extra || !categories.includes(category) || !validAvatar.test(file || '')) return '';
        return root+'/'+category+'/'+encodeURIComponent(file);
    }
    const localAvatarUrl = id => avatarPath(id, GCGImages.localRoots.avatars);
    const avatarUrl = id => avatarPath(id, GCGImages.roots.avatars);
    function loadAvatarImage(id, suffix, onload, onerror = () => {}) {
        const image = new Image();
        image.onload = () => onload(image);
        image.onerror = onerror;
        const base = avatarUrl(id);
        if (base) image.src = base + suffix;
        else onerror();
        return image;
    }
    async function avatars() {
        if (avatarStorage.enabled) {
            try {
                const response = await fetch(avatarStorage.base+'/avatar-list', {signal:AbortSignal.timeout(8000)});
                if (!response.ok) throw Error('Avatar list unavailable');
                const ids = await response.json();
                if (!Array.isArray(ids)) throw Error('Invalid avatar list');
                return [...new Set(ids.filter(id => {
                    if (typeof id !== 'string') return false;
                    const [category, file, extra] = id.split('/');
                    return !extra && categories.includes(category) && validAvatar.test(file || '');
                }))];
            } catch { /* Existing CSV remains available during a service outage. */ }
        }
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
    return {json, pairings, loadCards, avatars, avatarUrl, localAvatarUrl, loadAvatarImage, categories,
        pricing: dataUrl('pricing.csv', paths.pairings + '/' + paths.pricing),
        sets: dataUrl('sets.csv', paths.sets), emojis: dataUrl('custom-emojis.json', paths.emojis)};
})();
