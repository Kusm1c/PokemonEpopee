/**
 * Epopee: opens the roll preview of the Damage Base and PRÉ tags of a sheet. Each tag
 * carries its content in a <template> (partials/move-tags.hbs). The preview shows the
 * formula and its range; holding Alt adds where each part comes from.
 *
 * Every other tag explains itself (class pe-help, the text in `title`, or formatted in a
 * <template>): those are opened from the document, so they work wherever a tag is shown -
 * sheets, chat, item windows.
 *
 * Either kind opens once the pointer has rested on the tag, which fills up meanwhile.
 */

/** On <body> while Alt is held: the previews show their details (static/css). */
const DETAILS_CLASS = "pe-alt-details";

/** How long the pointer rests on a tag before its tooltip opens, in ms. */
const OPEN_DELAY = 500;
/** On a tag while it waits: the filling (static/css), which lasts OPEN_DELAY. */
const WAITING_CLASS = "pe-tip-waiting";
/** Opened by hand, after the delay; closed by tooltipster as on a plain hover. */
const TRIGGERS = { trigger: "custom", triggerClose: { mouseleave: true, originClick: true, touchleave: true } };

/** The tag waiting to open: {tag, timer}. There is one pointer, so there is one. */
let pending = null;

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
        if (open.size || pending?.tag.classList.contains("pe-preview")) event.preventDefault();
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
    $(tag).tooltipster({
        ...TRIGGERS,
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

/** The tooltip of a tag that explains itself. False when it has nothing to say. */
function activateHelp(tag, theme) {
    // Formatted (a type's match-ups), or the plain text of the title.
    const content = tag.querySelector(":scope > template")?.innerHTML.trim();
    if (!content && !tag.title) return false;
    $(tag).tooltipster({
        ...TRIGGERS,
        theme: `${theme} pe-tag-tooltip`,
        side: ["top", "bottom", "right", "left"],
        ...(content ? { content, contentAsHTML: true } : {}),
        maxWidth: 320
    });
    return true;
}

function cancelWait() {
    if (!pending) return;
    clearTimeout(pending.timer);
    pending.tag.classList.remove(WAITING_CLASS);
    pending = null;
}

/** Fills the tag, then opens its tooltip if the pointer is still on it. */
function wait(tag) {
    cancelWait();
    tag.classList.add(WAITING_CLASS);
    const timer = setTimeout(() => {
        cancelWait();
        // The sheet may have been drawn again, or closed, meanwhile.
        if (tag.isConnected) $(tag).tooltipster("open");
    }, OPEN_DELAY);
    pending = { tag, timer };
}

/**
 * Once for the whole page. A tag gets its tooltip the first time the pointer is on it - at
 * once, so that the browser does not show the title of its own in the meantime.
 */
function listenForTagTooltips() {
    const theme = "tooltipster-shadow ball-themes";
    const tags = ".pe-help, .pe-preview";
    $(document).on("mouseenter", tags, (event) => {
        const tag = event.currentTarget;
        const preview = tag.classList.contains("pe-preview");
        if (!$(tag).hasClass("tooltipstered")) {
            if (!(preview ? activatePreview : activateHelp)(tag, theme)) return;
        }
        // Alt may have been pressed or let go while the window was not listening.
        if (preview) showDetails(event.altKey);
        wait(tag);
    });
    $(document).on("mouseleave mousedown", tags, cancelWait);
}

export { activateMoveTooltips, listenForTagTooltips };
