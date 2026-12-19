/* =====================================================================
   GCG JAVASCRIPT — js/GCGPairCreator-config.js
   CONFIGURATION / USER-EDITABLE SETTINGS
   Search this file for: const, let, CONFIG, URL, and asset paths.
   Do not move existing declarations without checking initialization
   order; this cleanup preserves existing runtime behaviour.
   ===================================================================== */
const SUPABASE_URL = "https://vixudhbgvihtdynhcfey.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_zBf__8-D1Tu01z6i8Tg96g_Rx4BL33r";
const PASSWORD_CHECK_PATH = "/functions/v1/check-pair-password";
const CARD_BACK_URL = "images/basic/Card_White.png";
// Set choices are controlled by data/sets.csv (PairCreator column).
// GD06 uses the existing special card-management workflow.
const SETS = [];
async function loadPairCreatorSets() {
    const codes = await window.GCGSets.enabled('PairCreator');
    SETS.splice(0, SETS.length, ...codes.map(code => ({
        code,
        csvUrl: `data/${code}Pairings.csv`,
        imageFolder: code === "GD06" ? "DeckBuilder/Cards/GD06" : `images/${code}`
    })));
}
