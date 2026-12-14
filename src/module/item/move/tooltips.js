/**
 * Epopee: opens the roll preview of the Damage Base and PRÉ tags of a sheet. Each tag
 * carries its content in a <template> (partials/move-tags.hbs). The preview shows the
 * formula and its range; holding Alt adds where each part comes from.
 *
 * Every other tag explains itself (class pe-help, the text in `title`): those are opened
 * from the document, so they work wherever a tag is shown - sheets, chat, item windows.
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

function activatePreview(tag, theme) {
    const content = tag.querySelector(":scope > template")?.innerHTML;
    if (!content) return false;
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
    return true;
}

/**
 * @param {jQuery} html the sheet
 * @param {string} theme tooltipster themes of the sheet
 */
function activateMoveTooltips(html, theme) {
    $(html).find(".pe-preview").each((_, tag) => {
        if (!$(tag).hasClass("tooltipstered")) activatePreview(tag, theme);
    });
}

/**
 * Once for the whole page: a tag gets its tooltip the first time the pointer is on it.
 */
function listenForTagTooltips() {
    const theme = "tooltipster-shadow ball-themes";
    $(document).on("mouseenter", ".pe-help, .pe-preview", (event) => {
        const tag = event.currentTarget;
        if ($(tag).hasClass("tooltipstered")) return;
        if (tag.classList.contains("pe-preview")) {
            if (!activatePreview(tag, theme)) return;
            showDetails(event.altKey);
        } else {
            if (!tag.title) return;
            $(tag).tooltipster({
                theme: `${theme} pe-tag-tooltip`,
                side: ["top", "bottom", "right", "left"],
                maxWidth: 320
            });
        }
        // Its own hover listener was not there yet for this first one.
        $(tag).tooltipster("open");
    });
}

export { activateMoveTooltips, listenForTagTooltips };
