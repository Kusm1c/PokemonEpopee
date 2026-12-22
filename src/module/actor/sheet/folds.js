/**
 * Epopee: the blocks of the Pokémon and Trainer sheets that fold away, as the lists of the species sheet do.
 *
 * Two kinds of block, both closed by a click on their heading:
 *
 * - a panel with a heading of its own (`data-pe-fold="<key>"` on the `.swsh-box`: Statistics, Typing, Skills,
 *   Aptitudes, common Moves): everything under its first child folds;
 * - a list drawn by partials/item-display-partial.hbs (its header carries `data-pe-fold-type`): its rows fold
 *   under the header. Only the lists of Moves, Abilities, Aptitudes, Edges, Features, Statuses and Effects
 *   fold - an inventory's header has controls of its own.
 *
 * What is closed is kept by this browser, per kind of actor, so a block stays closed from one render of the
 * sheet to the next, and from one Pokémon to the next.
 */

const STORAGE_KEY = "pe.sheetFolds";

/** Types of list (the `type` of item-display-partial.hbs) that fold. */
const FOLDABLE_LISTS = new Set(["move", "ability", "capability", "edge", "pokeedge", "feat", "condition", "effect"]);

/** A click on one of these is meant for it, not for the heading around it. */
const OWN_CLICK = "a, button, input, select, textarea, label, .item-controls, .item-amount, [data-no-fold]";

const folded = (() => {
    try {
        return new Set(JSON.parse(globalThis.localStorage?.getItem(STORAGE_KEY) ?? "[]"));
    } catch (_error) {
        return new Set();
    }
})();

function save() {
    try {
        globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify([...folded]));
    } catch (_error) { /* storage unavailable: the choice lasts until the page is reloaded */ }
}

/** "Capacités naturelles (2/4)" -> "capacites-naturelles": the part of a title that does not move. */
function slug(text) {
    return String(text ?? "")
        .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/\(.*?\)/g, "")
        .replace(/[^a-z]+/g, "-")
        .replace(/^-+|-+$/g, "");
}

/**
 * Makes `head` fold `holder`: the attribute `data-folded` is on the holder (the panel, or the list header
 * itself), where the style reads it (css/folds.css).
 */
function wire(head, holder, key) {
    holder.dataset.peFoldable = "";
    if (folded.has(key)) holder.dataset.folded = "";
    head.classList.add("pe-fold-head");
    head.addEventListener("click", (event) => {
        if (event.target.closest(OWN_CLICK)) return;
        const closed = holder.toggleAttribute("data-folded");
        if (closed) folded.add(key);
        else folded.delete(key);
        save();
    });
}

/**
 * @param {jQuery|HTMLElement} html the rendered sheet
 * @param {Application} sheet the Pokémon or Trainer sheet
 */
function activateFolds(html, sheet) {
    const root = html?.[0] ?? html;
    if (!root?.querySelectorAll) return;
    const scope = sheet?.actor?.type ?? "actor";

    for (const box of root.querySelectorAll("[data-pe-fold]")) {
        const head = box.firstElementChild;
        if (head) wire(head, box, `${scope}:${box.dataset.peFold}`);
    }

    for (const head of root.querySelectorAll(".item-list-header[data-pe-fold-type]")) {
        const type = head.dataset.peFoldType;
        if (!FOLDABLE_LISTS.has(type)) continue;
        // The Natural and Technical Moves are two lists of one type; each box says which.
        const kind = head.closest("[data-acquisition]")?.dataset.acquisition ?? "";
        const title = slug(head.querySelector(".title")?.textContent);
        wire(head, head, `${scope}:list:${type}:${kind}:${title}`);
    }
}

export { activateFolds };
