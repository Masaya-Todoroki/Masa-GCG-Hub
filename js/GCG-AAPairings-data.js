const SUPABASE_URL = window.GCG_SUPABASE_URL;
const SUPABASE_PUBLISHABLE_KEY = window.GCG_SUPABASE_PUBLISHABLE_KEY;
// The existing secret shortcut / long-press unlocks all hidden sets.
const HIDDEN_SET_CODES = new Set();
const PREVIEW_SESSION_KEY = "gcg-aa-hidden-preview";
let showHiddenSets = sessionStorage.getItem(PREVIEW_SESSION_KEY) === "unlocked";
function toggleHiddenSets() {
    showHiddenSets = !showHiddenSets;
    if (showHiddenSets) {
        sessionStorage.setItem(PREVIEW_SESSION_KEY, "unlocked");
    }
    else {
        sessionStorage.removeItem(PREVIEW_SESSION_KEY);
    }
    if (!showHiddenSets && currentSet && HIDDEN_SET_CODES.has(currentSet.code)) {
        const firstVisible = SETS.find(set => !set.hidden);
        loadSet(firstVisible?.code || "", true);
    }
    else if (!currentSet && showHiddenSets && SETS.length) {
        loadSet(SETS[0].code, false);
    }
    else {
        renderSetButtons();
    }
}
let currentSet = null;
let cards = [];
let cardMap = {};
let pricingLinks = {};
const pageTitle = document.getElementById("page-title");
const setButtons = document.getElementById("set-buttons");
const statusBox = document.getElementById("status-box");
const galleryView = document.getElementById("gallery-view");
const detailView = document.getElementById("detail-view");
const cardGrid = document.getElementById("card-grid");
const pairGrid = document.getElementById("pair-grid");
const detailTitle = document.getElementById("detail-title");
const selectedCard = document.getElementById("selected-card");
const backButton = document.getElementById("back-button");
const emptyMessage = document.getElementById("empty-message");
const searchInput = document.getElementById("search-input");
const galleryEmpty = document.getElementById("gallery-empty");
function getImage(cardId) {
    return GCGImages.card(cardId, 'alt');
}
// Try the alt art first, then the regular card, then a generic placeholder.
function enableImageFallback(img, cardId) {
    if (!img)
        return;
    const fallbackImages = [GCGImages.card(cardId), GCGImages.cardBack];
    let nextFallback = 0;
    img.addEventListener("error", () => {
        if (nextFallback < fallbackImages.length) {
            img.closest(".card-art")?.classList.add("unrevealed");
            img.src = fallbackImages[nextFallback++];
        }
    });
}
const {parseCSVLine, extractCardId} = GCGPairingData;
const parseCSV = text => GCGPairingData.parseCSV(text, true);
async function loadPricingLinks() {
    pricingLinks = {};
    const pricingUrl = GCGData.pricing;
    try {
        const response = await fetch(pricingUrl);
        if (!response.ok) {
            console.log(`No pricing CSV found at ${pricingUrl}. Links will be hidden.`);
            return;
        }
        const text = await response.text();
        const lines = text
            .split(/\r?\n/)
            .filter(line => line.trim() !== "");
        const headers = parseCSVLine(lines[0]);
        for (let i = 1; i < lines.length; i++) {
            const cols = parseCSVLine(lines[i]);
            const id = extractCardId(cols[0]);
            if (!id)
                continue;
            pricingLinks[id] = {};
            for (let j = 1; j < headers.length; j++) {
                const key = headers[j].trim().toLowerCase();
                pricingLinks[id][key] = (cols[j] || "").trim();
            }
        }
    }
    catch (error) {
        console.log("Could not load pricing links. Links will be hidden.", error);
    }
}
function getPricingHTML(cardId) {
    const links = pricingLinks[cardId];
    if (!links) {
        return "";
    }
    let html = "";
    Object.entries(links).forEach(([site, url]) => {
        if (url) {
            const name = site.charAt(0).toUpperCase() + site.slice(1);
            html += `
                    <p><strong>${name}:</strong>
                    <a href="${url}" target="_blank" rel="noopener noreferrer">
                        Open Site
                    </a></p>`;
        }
    });
    return html;
}
function hasSupabaseConfig() {
    return (SUPABASE_URL &&
        SUPABASE_PUBLISHABLE_KEY &&
        !SUPABASE_PUBLISHABLE_KEY.includes("PASTE_YOUR"));
}
async function loadSupabasePairings(setCode) {
    if (!hasSupabaseConfig()) {
        throw new Error("Masa forgot something!!!");
    }
    // Only request rows where either side begins with the selected set code.
    const encodedSet = encodeURIComponent(`${setCode}-%`);
    const query = `or=(card_1.like.${encodedSet},card_2.like.${encodedSet})&select=card_1,card_2`;
    const url = `${SUPABASE_URL}/rest/v1/pairings?${query}`;
    const response = await fetch(url, {
        headers: {
            apikey: SUPABASE_PUBLISHABLE_KEY,
            Authorization: `Bearer ${SUPABASE_PUBLISHABLE_KEY}`
        }
    });
    if (!response.ok) {
        const details = await response.text();
        throw new Error(`Error Code: ${response.status}: ${details}`);
    }
    const rows = await response.json();
    const pairMap = {};
    function addPair(fromId, toId) {
        if (!fromId || !toId || fromId === toId)
            return;
        if (!pairMap[fromId])
            pairMap[fromId] = new Set();
        pairMap[fromId].add(toId);
    }
    rows.forEach(row => {
        const card1 = String(row.card_1 || "").trim().toUpperCase();
        const card2 = String(row.card_2 || "").trim().toUpperCase();
        // A single database row works in both directions on the website.
        addPair(card1, card2);
        addPair(card2, card1);
    });
    return pairMap;
}
function applySupabasePairings(pairMap) {
    cards.forEach(card => {
        card.pairs = pairMap[card.id]
            ? Array.from(pairMap[card.id])
            : [];
    });
}
