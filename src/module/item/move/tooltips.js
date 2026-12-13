/**
 * Epopee: opens the roll preview of the Damage Base and PRÉ tags of a sheet. Each tag
 * carries its content in a <template> (partials/move-tags.hbs). The preview shows the
 * formula and its range; holding Alt adds where each part comes from.
 */

/** On <body> while Alt is held: the previews show their details (static/css). */
const DETAILS_CLASS = "pe-alt-details";

/** The previews on screen, to put back in place when they grow or shrink. */
const open = new Set();
let listening = false;

function showDetails(shown) {
    if (document.body.classList.contains(DETAILS_CLASS) === shown) return;
    document.body.classList.toggle(DETAILS_CLASS, shown);
    for (const instance of open) instance.reposition();
}

function listenToAlt() {
    if (listening) return;
    listening = true;
    const onKey = (event) => {
        if (event.key !== "Alt") return;
        // Alone, Alt would otherwise move the focus to the browser's menu.
        if (open.size) event.preventDefault();
        showDetails(event.type === "keydown");
    };
    // Capture: before anything that would stop the event on its way.
    window.addEventListener("keydown", onKey, true);
    window.addEventListener("keyup", onKey, true);
    // Alt+Tab leaves no keyup behind.
    window.addEventListener("blur", () => showDetails(false));
}

/**
 * @param {jQuery} html the sheet
 * @param {string} theme tooltipster themes of the sheet
 */
function activateMoveTooltips(html, theme) {
    $(html).find(".tag.pe-preview").each((_, tag) => {
        const content = tag.querySelector(":scope > template")?.innerHTML;
        if (!content) return;
        listenToAlt();
        // Alt may have been pressed or let go while the window was not listening.
        $(tag).on("mouseenter", (event) => showDetails(event.altKey));
        $(tag).tooltipster({
            theme: `${theme} pe-move-tooltip`,
            // With its details it may be too tall for above the tag: beside it, then.
            side: ["top", "right", "left", "bottom"],
            content,
            contentAsHTML: true,
            maxWidth: 380,
            functionReady: (instance) => open.add(instance),
            functionAfter: (instance) => open.delete(instance)
        });
    });
}

export { activateMoveTooltips };
