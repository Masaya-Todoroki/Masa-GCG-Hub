/* =====================================================================
   GCG JAVASCRIPT — js/GCG-AAPairings-config.js
   CONFIGURATION / USER-EDITABLE SETTINGS
   Search this file for: const, let, CONFIG, URL, and asset paths.
   Do not move existing declarations without checking initialization
   order; this cleanup preserves existing runtime behaviour.
   ===================================================================== */
// Set visibility comes from data/sets.csv; AAPreview enables the existing
// hidden gallery shortcut without exposing the set to normal visitors.
const SETS = [];
async function loadAASets() {
    const rows = await window.GCGSets.load();
    const entries = rows.filter(row => row.AAPairings || row.AAPreview).map(row => ({
        code: row.code,
        hidden: !row.AAPairings,
        label: row.code,
        title: `${row.code} - Alt Art Pairings`,
        csvUrl: `data/${row.code}Pairings.csv`,
        imageFolder: `images/${row.code}`
    }));
    SETS.splice(0, SETS.length, ...entries);
}
