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
    function query(input, {fields, special}) {
        const text = normalize(input);
        function matches(card) {
            if (!text || special?.(card, text)) return true;
            const haystack = [card.id, card.name, alternateName(card.name), ...fields(card)].join(' ').toLowerCase();
            return haystack.includes(text);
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
    const arr = x => Array.isArray(x) ? x : [];
    const pilotNames = c => arr(c.pilot?.names).length ? arr(c.pilot.names) : c.pilot?.name ? [c.pilot.name] : c.type === 'Pilot' ? [c.name] : [];
    // Command/Pilot traits may be on the card itself (new JSON) or inside pilot (legacy JSON).
    const pilotTraits = c => isPilot(c) ? [...new Set([...arr(c.traits), ...arr(c.pilot?.traits)])] : [];
    const isPilot = c => !!c.pilot || c.type === 'Pilot';
    function normalizeMatch(v) { return String(v ?? '').normalize('NFKC').toLowerCase().replace(/[“”"'`]/g, '').replace(/\s+/g, ' ').trim(); }
    function cleanTrait(v) { return normalizeMatch(v).replace(/^\(/, '').replace(/\)\s*(trait)?$/, '').replace(/\s+trait$/, '').trim(); }
    function match(c, p) {
        const names = new Set(pilotNames(p).map(normalizeMatch));
        const traits = new Set(pilotTraits(p).map(cleanTrait));
        const namedLinks = arr(c.link_conditions);
        const traitLinks = arr(c.link_trait_conditions);
        // Some earlier JSON files put a printed '(Trait) Trait' link into link_conditions.
        // New set JSONs store BOTH Pilot names and Pilot traits in link_conditions.
        // Match either kind, including plain traits such as "Orb" or "Zeon".
        // Legacy link_trait_conditions is supported for older set files.
        const link = namedLinks.some(x => names.has(normalizeMatch(x)) || traits.has(cleanTrait(x)))
            || traitLinks.some(x => traits.has(cleanTrait(x)));
        const pc = c.pair_conditions || {};
        let pair = arr(pc.pilot_names).some(x => names.has(normalizeMatch(x)))
            || arr(pc.pilot_traits).some(x => traits.has(cleanTrait(x)));
        if (pair && c.pair_min_pilot_level != null)
            pair = (Number(p.level) || 0) >= Number(c.pair_min_pilot_level);
        return { link, pair };
    }
    function catalogue(cards, input, eligible, tokensByCard, sortCards = list => list) {
        const search = query(input, {
            fields: c => [...arr(c.traits), ...pilotNames(c), ...pilotTraits(c), ...arr(c.keywords)],
            special: (c, text) => text === 'token' && tokensByCard.get(c.id)?.length > 0
        });
        const directMatch = search.matches;
        const direct = cards.filter(c => eligible(c) && directMatch(c));
        if (!search.text) return sortCards(direct);
        // Include Units linked/paired with directly matching Pilots, after all direct search results.
        // Use the same compatibility rules as the card inspector.
        const matchingPilots = cards.filter(c => isPilot(c) && directMatch(c));
        const directIds = new Set(direct.map(c => c.id));
        const linkedUnits = [], pairedUnits = [];
        if (matchingPilots.length) {
            for (const c of cards) {
                if (c.type !== 'Unit' || !eligible(c) || directIds.has(c.id)) continue;
                let isLink = false, isPair = false;
                for (const p of matchingPilots) {
                    const result = match(c, p);
                    if (result.link) { isLink = true; break; }
                    if (result.pair) isPair = true;
                }
                if (isLink) linkedUnits.push(c);
                else if (isPair) pairedUnits.push(c);
            }
        }
        return [...search.ordered(sortCards(direct)), ...sortCards(linkedUnits), ...sortCards(pairedUnits)];
    }
    return {catalogue, arr, pilotNames, pilotTraits, isPilot, match, filter, compare, rank, setOf};
})();
