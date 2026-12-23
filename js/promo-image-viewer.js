/* PROMO VIEWER SETTINGS
   Mark galleries with data-promo-gallery and card buttons with
   data-promo-viewer, data-image and data-alt. Navigation loops within the gallery. */
(() => {
    const settings = {
        gallery: "[data-promo-gallery]",
        trigger: "button[data-promo-viewer][data-image]"
    };

    const dialog = document.createElement("dialog");
    dialog.className = "promo-card-viewer";
    dialog.setAttribute("aria-label", "Card preview");
    dialog.innerHTML =
        '<div class="promo-card-viewer__stage">' +
        '<button type="button" class="promo-card-viewer__close" aria-label="Close preview">×</button>' +
        '<button type="button" class="promo-card-viewer__previous" aria-label="Previous card">‹</button>' +
        '<img class="promo-card-viewer__image" alt="">' +
        '<button type="button" class="promo-card-viewer__next" aria-label="Next card">›</button>' +
        '<div class="promo-card-viewer__caption" aria-live="polite" aria-atomic="true"></div>' +
        '</div>';
    document.body.appendChild(dialog);

    const stage = dialog.querySelector(".promo-card-viewer__stage");
    const image = dialog.querySelector(".promo-card-viewer__image");
    const close = dialog.querySelector(".promo-card-viewer__close");
    const previous = dialog.querySelector(".promo-card-viewer__previous");
    const next = dialog.querySelector(".promo-card-viewer__next");
    const caption = dialog.querySelector(".promo-card-viewer__caption");
    let gallery = null;
    let current = null;
    let opener = null;
    let previousOverflow = "";

    function buttons() {
        return gallery ? Array.from(gallery.querySelectorAll(settings.trigger)) : [];
    }

    function showCard(button, list) {
        const index = list.indexOf(button);
        if (index < 0) return;
        current = button;
        const src = button.dataset.image;
        const alt = button.dataset.alt || "Promo card";
        image.alt = alt;
        if (image.getAttribute("src") !== src) image.src = src;
        caption.textContent = alt + " · " + (index + 1) + " / " + list.length;
        previous.setAttribute("aria-disabled", String(list.length < 2));
        next.setAttribute("aria-disabled", String(list.length < 2));
    }

    function move(direction) {
        const list = buttons();
        const index = list.indexOf(current);
        if (index >= 0 && list.length > 1) showCard(list[(index + direction + list.length) % list.length], list);
    }

    // EX galleries can add cards in batches while the preview is open.
    const observer = new MutationObserver(() => {
        if (dialog.open) showCard(current, buttons());
    });

    document.addEventListener("click", event => {
        const button = event.target.closest(settings.trigger);
        const group = button && button.closest(settings.gallery);
        if (!group || dialog.open) return;
        gallery = group;
        opener = button;
        previousOverflow = document.body.style.overflow;
        showCard(button, buttons());
        dialog.showModal();
        document.body.style.overflow = "hidden";
        close.focus();
        observer.observe(gallery, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-image", "data-alt"] });
    });

    previous.addEventListener("click", () => move(-1));
    next.addEventListener("click", () => move(1));
    close.addEventListener("click", () => dialog.close());
    dialog.addEventListener("click", event => {
        if (event.target === dialog || event.target === stage) dialog.close();
    });
    dialog.addEventListener("keydown", event => {
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
            event.preventDefault();
            move(event.key === "ArrowLeft" ? -1 : 1);
        }
    });
    dialog.addEventListener("close", () => {
        observer.disconnect();
        document.body.style.overflow = previousOverflow;
        image.removeAttribute("src");
        image.alt = "";
        if (opener && opener.isConnected) opener.focus({ preventScroll: true });
        gallery = current = opener = null;
    });
})();