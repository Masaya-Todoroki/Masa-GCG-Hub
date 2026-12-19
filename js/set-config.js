/* =====================================================================
   MASA'S GCG HUB — SHARED CARD SET CONFIGURATION
   Edit data/sets.csv at the website root to enable/disable sets.
   One row per set; Y = enabled, N = disabled. No duplicate codes.
   The CSV is the only source of which sets appear on each page.
   ===================================================================== */
(function () {
    'use strict';
    const CSV_URL = new URL('../data/sets.csv', document.currentScript.src).href;
    const CONFIG_TIMEOUT_MS = 12000;
    const COLUMNS = ['DeckBuilder', 'ProxyMaker', 'Streams', 'AAPairings', 'Reveals', 'AASP', 'Homepage', 'PairCreator', 'AAPreview'];
    let pending = null;

    // The configuration contains only set codes and Y/N flags. Also accept
    // Excel-style quoted cells, BOM, surrounding spaces and CRLF line endings.
    function cells(line) {
        return line.split(',').map(value => value.trim().replace(/^"(.*)"$/, '$1').trim());
    }
    function parse(text) {
        const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/).filter(line => line.trim() && !line.trim().startsWith('#'));
        if (!lines.length) throw new Error('data/sets.csv is empty.');
        const header = cells(lines[0]).map(value => value.toLowerCase());
        const required = ['Set', ...COLUMNS];
        const positions = Object.fromEntries(required.map(name => [name, header.indexOf(name.toLowerCase())]));
        if (new Set(header).size !== header.length || required.some(name => positions[name] < 0))
            throw new Error('data/sets.csv must contain the Set column and each feature column, once.');
        const seen = new Set();
        return Object.freeze(lines.slice(1).map((line, index) => {
            const row = cells(line), code = (row[positions.Set] || '').toUpperCase();
            if (!/^[A-Z]{2}\d{2,}$/.test(code) || seen.has(code))
                throw new Error('Invalid or duplicate set code on CSV row ' + (index + 2) + ': ' + code);
            seen.add(code);
            const entry = { code };
            for (const column of COLUMNS) {
                const value = (row[positions[column]] || '').toUpperCase();
                if (value !== 'Y' && value !== 'N')
                    throw new Error(code + ': ' + column + ' must be Y or N in data/sets.csv.');
                entry[column] = value === 'Y';
            }
            return Object.freeze(entry);
        }));
    }
    function load() {
        if (!pending) pending = (async () => {
            const response = await fetch(CSV_URL, { cache: 'no-cache', signal: AbortSignal.timeout(CONFIG_TIMEOUT_MS) });
            if (!response.ok) throw new Error('Could not load data/sets.csv (HTTP ' + response.status + ').');
            return parse(await response.text());
        })().catch(error => { pending = null; throw error; });
        return pending;
    }
    async function enabled(column) {
        if (!COLUMNS.includes(column)) throw new Error('Unknown set feature: ' + column);
        return (await load()).filter(row => row[column]).map(row => row.code);
    }
    // Preserve the reveal viewers' current behaviour: newest enabled GD set
    // is selected if there is no valid URL selection; other sets remain available.
    function defaultSet(codes) {
        const gd = codes.filter(code => /^GD\d+$/.test(code)).sort((a,b)=>Number(a.slice(2))-Number(b.slice(2)));
        return gd[gd.length - 1] || codes[codes.length - 1] || '';
    }
    window.GCGSets = Object.freeze({ load, enabled, defaultSet });
})();
