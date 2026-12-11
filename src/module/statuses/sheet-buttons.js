/**
 * Epopee: the status buttons of the actor sheets.
 *   - header: "Rappel" (Pokémon); "Jets de statut" is in the "Actions rapides" menu;
 *   - the dice beside the title of the status list (item-display-partial.hbs, `.status-rolls`).
 * The engine is imported when a button is clicked, as PTUCombatant#startTurn does.
 */

import { localize } from "../i18n.js";

const K = "PTU.Epopee.Status.Button";

/** The turn's status rolls, out of the combat turn (a late roll, a forgotten one). */
async function rollStatuses(actor, event = null) {
    const { runStatusResistances } = await import("./engine.js");
    return runStatusResistances(actor, { event, silent: false });
}

/** "Rappelé dans sa Pokéball pendant au moins un tour": the statuses this purges. */
async function recallStatuses(actor) {
    const { purgeOnRecall } = await import("./engine.js");
    const changed = await purgeOnRecall(actor);
    if (!changed.length) ui.notifications.info(localize(`${K}.RecallNothing`, { name: actor.name }));
    return changed;
}

/**
 * The header buttons, for `_getHeaderButtons` (unshifted: listed in this order).
 * @param {Actor} actor
 * @param {object} [options]
 * @param {boolean} [options.roll=true] include "Jets de statut" - the sheets leave it
 *        out: it is in their "Actions rapides" menu (actor/quick-actions.js)
 * @returns {object[]}
 */
function statusHeaderButtons(actor, { roll = true } = {}) {
    if (!actor?.isOwner) return [];
    const buttons = [];
    if (roll) {
        buttons.push({
            label: localize(`${K}.Roll`),
            class: "status-rolls",
            icon: "fas fa-dice-d20",
            onclick: (event) => rollStatuses(actor, event)
        });
    }
    if (actor.type === "pokemon") {
        buttons.push({
            label: localize(`${K}.Recall`),
            class: "status-recall",
            icon: "fas fa-arrow-rotate-left",
            onclick: () => recallStatuses(actor)
        });
    }
    return buttons;
}

/** The dice beside the status list's title. */
function activateStatusListeners(html, actor) {
    const root = html?.jquery ? html : $(html);
    root.find(".item-list-header .status-rolls").on("click", (event) => {
        event.preventDefault();
        event.stopPropagation();
        rollStatuses(actor, event);
    });
}

export { statusHeaderButtons, activateStatusListeners, rollStatuses, recallStatuses };
