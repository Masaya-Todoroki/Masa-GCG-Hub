// DECK BUILDER SETTINGS — card rules, display order and catalogue sizing.
// Target size is the displayed goal. Copy limits also apply to imports and saved decks.
const DECK_SETTINGS = {
    copies: 4,
    target: 50,
    pageSize: 48,
    tournamentBatch: 8,
    types: ['Unit', 'Pilot', 'Command', 'Base'],
    filterColours: { Blue: ['#2267c5', '#192e4c', '#35619a'], Green: ['#25864c', '#193b2d', '#34724e'], Red: ['#c6404b', '#45232e', '#92505a'], Purple: ['#8046bb', '#322442', '#68478a'], White: ['#b7c1d0', '#424a56', '#8e9baa'] },
    grid: {min: 3, initial: 4, max: 8}
};

// CARD SETS — edit the shared list at ../data/sets.csv (relative to DeckBuilder).
// This configuration is intentionally shared with every other site tool.
async function loadDeckBuilderSets() {
    return window.GCGSets.enabled('DeckBuilder');
}
