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
        csvUrl: GCGData.pairings(row.code)
    }));
    SETS.splice(0, SETS.length, ...entries);
}
