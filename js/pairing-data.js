// PAIRING CSV — type in column 1 and card ID plus name in column 2.
window.GCGPairingData = (() => {
    const idPattern = /[A-Z]{2}\d{2,}-\d{3}/i;
    const extractCardId = value => String(value || '').match(idPattern)?.[0].toUpperCase() || '';
    const removeCardId = value => String(value || '').replace(idPattern, '').trim();
    function normalizeName(value) {
        return String(value || "")
            .trim()
            .replace(/\s+/g, " ")
            .replace(/[“”]/g, '"')
            .replace(/[‘’]/g, "'");
    }
    function parseCSVLine(line) {
        const values = [];
        let current = "";
        let inQuotes = false;
        for (let i = 0; i < line.length; i++) {
            const char = line[i];
            const nextChar = line[i + 1];
            if (char === '"') {
                if (inQuotes && nextChar === '"') {
                    current += '"';
                    i++;
                }
                else {
                    inQuotes = !inQuotes;
                }
            }
            else if (char === "," && !inQuotes) {
                values.push(current);
                current = "";
            }
            else {
                current += char;
            }
        }
        values.push(current);
        return values.map(value => value.trim());
    }
    function parseCSV(text, gallery = false) {
        const lines = text.split(/\r?\n/).filter(line => line.trim() !== "");
        if (lines.length < 2)
            return [];
        const result = [];
        for (let i = 1; i < lines.length; i++) {
            const cols = parseCSVLine(lines[i]);
            const type = (cols[0] || "").trim();
            const id = extractCardId(cols[1]);
            const raw = removeCardId(cols[1]);
            const name = gallery ? normalizeName(raw) : raw;
            if (!id || (gallery && !name))
                continue;
            result.push({ id, type, name });
        }
        return result;
    }
    return {parseCSV, parseCSVLine, extractCardId};
})();
