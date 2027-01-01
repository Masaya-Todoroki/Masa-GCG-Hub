/* =====================================================================
   GCG JAVASCRIPT — js/admin-indicator.js
   CONFIGURATION / USER-EDITABLE SETTINGS
   Search this file for: const, let, CONFIG, URL, and asset paths.
   Do not move existing declarations without checking initialization
   order; this cleanup preserves existing runtime behaviour.
   ===================================================================== */
(() => {
    const controls = document.querySelectorAll('#gcg-admin-indicator, #gcg-admin-pair-tab, #news-admin-controls');
    if (!controls.length)
        return;
    const url = window.GCG_SUPABASE_URL;
    const key = window.GCG_SUPABASE_PUBLISHABLE_KEY;
    if (!window.supabase || !url || !key || !/^https:\/\/.+\.supabase\.co\/?$/.test(url) || key.startsWith('PASTE_'))
        return;
    const client = window.supabase.createClient(url, key);
    let checkNumber = 0;
    let adminId = null;
    function setVisible(visible) {
        controls.forEach(control => { control.hidden = !visible; });
    }
    async function update() {
        const current = ++checkNumber;
        setVisible(false);
        let verifiedId = null;
        try {
            const { data: { user }, error } = await client.auth.getUser();
            if (!error && user && current === checkNumber) {
                const { data: allowed, error: roleError } = await client.rpc('gcg_is_admin');
                if (!roleError && allowed === true)
                    verifiedId = user.id;
            }
        }
        catch (_) {
            // Keep admin controls hidden if the session or role cannot be verified.
        }
        if (current !== checkNumber)
            return;
        if (adminId !== verifiedId) {
            adminId = verifiedId;
            document.dispatchEvent(new Event('gcg-admin-changed'));
        }
        setVisible(!!adminId);
    }
    client.auth.onAuthStateChange(() => { setTimeout(update, 0); });
    update();
    document.addEventListener('visibilitychange', () => { if (!document.hidden)
        update(); });
})();
