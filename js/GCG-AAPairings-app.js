/* =====================================================================
   GCG JAVASCRIPT — js/GCG-AAPairings-app.js
   CONFIGURATION / USER-EDITABLE SETTINGS
   Search this file for: const, let, CONFIG, URL, and asset paths.
   Do not move existing declarations without checking initialization
   order; this cleanup preserves existing runtime behaviour.
   ===================================================================== */
backButton.addEventListener("click", goBack);
searchInput.addEventListener("input", handleSearch);
window.addEventListener("popstate", () => {
    loadSet(getSetFromUrl(), false);
});
document.addEventListener("keydown", event => {
    if (event.ctrlKey && event.shiftKey && event.code === "Digit6" && !event.repeat) {
        event.preventDefault();
        toggleHiddenSets();
    }
});
// On mobile, press and hold the page title for 3 seconds.
// Pointer events also support a mouse hold on desktop.
let titleHoldTimer = null;
let titleHoldStart = null;
let titleHoldTriggered = false;
function cancelTitleHold() {
    clearTimeout(titleHoldTimer);
    titleHoldTimer = null;
    titleHoldStart = null;
}
pageTitle.style.touchAction = "pan-y";
pageTitle.style.userSelect = "none";
pageTitle.style.webkitUserSelect = "none";
pageTitle.addEventListener("pointerdown", event => {
    if (event.button !== 0)
        return;
    cancelTitleHold();
    titleHoldTriggered = false;
    titleHoldStart = { x: event.clientX, y: event.clientY };
    titleHoldTimer = setTimeout(() => {
        titleHoldTriggered = true;
        toggleHiddenSets();
        cancelTitleHold();
    }, GCGSite.holdMs);
});
pageTitle.addEventListener("pointermove", event => {
    if (titleHoldStart && Math.hypot(event.clientX - titleHoldStart.x, event.clientY - titleHoldStart.y) > 12) {
        cancelTitleHold();
    }
});
["pointerup", "pointercancel", "pointerleave"].forEach(type => pageTitle.addEventListener(type, cancelTitleHold));
pageTitle.addEventListener("contextmenu", event => {
    if (titleHoldTimer || titleHoldTriggered)
        event.preventDefault();
});
async function init() {
    try {
        await loadAASets();
        HIDDEN_SET_CODES.clear();
        SETS.filter(set => set.hidden).forEach(set => HIDDEN_SET_CODES.add(set.code));
        await loadSet(getSetFromUrl(), false);
    } catch (error) {
        console.error(error);
        statusBox.classList.remove("hidden");
        statusBox.textContent = error.message || "Could not load set configuration.";
    }
}
init();
