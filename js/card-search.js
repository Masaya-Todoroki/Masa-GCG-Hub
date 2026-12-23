// CATALOGUE SETTINGS — search priority and set ordering for both tools.
window.GCGCardSearch = (() => {
    const exactNameFirst = true;
    const lastGroup = /^EB\d+$/i;
    const normalize = value => String(value ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
    // Japanese names used in card searches.
    const nameAliases = [
        [/\bburning gundam\b/g, 'god gundam'],
        [/\bburning finger\b/g, 'god finger']
    ];
    const alternateName = name => nameAliases.reduce(
        (value, [pattern, replacement]) => value.replace(pattern, replacement), normalize(name)
    );
    const setOf = id => id.split('-')[0];
    const rank = id => Number(lastGroup.test(setOf(id)));
    function compare(a, b, ascending = true) {
        return rank(a.id) - rank(b.id) ||
            a.id.localeCompare(b.id, undefined, {numeric:true}) * (ascending ? 1 : -1);
    }
    // Deck Builder searches a phrase across additional fields. Proxy Maker accepts separate words.
    function query(input, {words = false, fields = () => [], special} = {}) {
        const text = normalize(input);
        const terms = words ? text.split(' ') : [text];
        function matches(card) {
            if (!text || special?.(card, text)) return true;
            const haystack = [card.id, card.name, alternateName(card.name), ...fields(card)].join(' ').toLowerCase();
            return terms.every(term => haystack.includes(term));
        }
        function ordered(cards) {
            if (!text || !exactNameFirst) return cards;
            const exact = [], other = [];
            for (const card of cards) (normalize(card.name) === text ? exact : other).push(card);
            return exact.concat(other);
        }
        return {text, matches, ordered};
    }
    // An omitted set filter allows all sets. An empty set selection hides all cards. Deck and proxy catalogues use different card shapes.
    function filter({sets, colours, type}) {
        return card => (!sets || sets.has(setOf(card.id))) &&
            (!colours?.size || (Array.isArray(card.colours) ? card.colours : [card.color]).some(c => colours.has(c))) &&
            (!type || (Array.isArray(card.types) ? card.types : [card.type]).includes(type));
    }
    return {query, filter, compare, rank, setOf};
})();
