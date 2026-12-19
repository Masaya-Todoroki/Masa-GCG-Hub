// CARD SETS — edit the shared list at ../data/sets.csv (relative to DeckBuilder).
// This configuration is intentionally shared with every other site tool.
async function loadDeckBuilderSets() {
    return window.GCGSets.enabled('DeckBuilder');
}
