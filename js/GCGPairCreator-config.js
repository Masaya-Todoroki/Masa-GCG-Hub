const SUPABASE_URL = window.GCG_SUPABASE_URL;
const SUPABASE_PUBLISHABLE_KEY = window.GCG_SUPABASE_PUBLISHABLE_KEY;
const PASSWORD_CHECK_PATH = "/functions/v1/check-pair-password";
const CARD_BACK_URL = GCGImages.cardBack;
// Set with manual unrevealed-card management. Check backend support before changing.
const MANAGED_SET = 'GD06';
const EXTRA_CARD_REFRESH_MS = 20000;
const managedId = id => typeof id === "string" && id.startsWith(MANAGED_SET + '-') && /^\d{3}$/.test(id.slice(MANAGED_SET.length + 1));
const SETS = [];
async function loadPairCreatorSets() {
    const codes = await window.GCGSets.enabled('PairCreator');
    SETS.splice(0, SETS.length, ...codes.map(code => ({
        code,
        csvUrl: GCGData.pairings(code)
    })));
}
