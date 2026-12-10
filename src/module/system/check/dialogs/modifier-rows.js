/**
 * Epopee: the modifier rows shared by the check and damage roll dialogs.
 *
 * - Ticking or unticking a row is the player's choice: it sticks, even when the total is
 *   recalculated with roll options (a substitution toggled afterwards).
 * - A variable modifier ("variable": true on a FlatModifier) shows "+???": its value is
 *   typed in the row. Typing a value ticks it; ticking it with no value puts the cursor
 *   in the field.
 * - An editable modifier (a training's spontaneous bonus) shows its value in a field: the
 *   value can be changed without ticking or unticking it.
 * - A modifier that does not count because a better one shares its stack key stays in
 *   the list, greyed out with a note, so a bonus that does not stack no longer disappears
 *   without a word - and the player can still pick it instead.
 */

import { localize } from "../../../i18n.js";

/**
 * @param {JQuery} $html the dialog's content
 * @param {object} app the dialog: `check` is its StatisticModifier, `render()` redraws it
 * @param {string} rowSelector what wraps the modifier checkboxes
 */
function activateModifierRows($html, app, rowSelector = ".dialog-row") {
    for (const checkbox of $html.find(`${rowSelector} input[type=checkbox].modifier-checkbox`)) {
        checkbox.addEventListener("click", (event) => {
            const box = event.currentTarget;
            const index = Number(box.dataset.modifierIndex);
            const modifier = app.check.modifiers[index];
            if (!modifier) return;

            setChoice(modifier, box.checked);
            app.check.calculateTotal();
            // A variable modifier ticked with no value yet: ask for it.
            app._focusVariable = modifier.variable && box.checked && !modifier.modifier ? index : null;
            app.render();
        });
    }

    for (const input of $html.find("input.variable-value")) {
        input.addEventListener("change", (event) => {
            const field = event.currentTarget;
            const index = Number(field.dataset.modifierIndex);
            const modifier = app.check.modifiers[index];
            if (!modifier) return;

            const value = Number.isFinite(Number(field.value)) ? Number(field.value) : 0;
            if (typeof modifier.setValue === "function") modifier.setValue(value);
            else modifier.modifier = value;
            setChoice(modifier, field.value !== "" && value !== 0);
            app.check.calculateTotal();
            app.render();
        });
    }

    for (const input of $html.find("input.editable-value")) {
        input.addEventListener("change", (event) => {
            const field = event.currentTarget;
            const modifier = app.check.modifiers[Number(field.dataset.modifierIndex)];
            if (!modifier) return;

            const value = Number(field.value);
            if (typeof modifier.setValue === "function") modifier.setValue(Number.isFinite(value) ? value : 0);
            else modifier.modifier = Number.isFinite(value) ? value : 0;
            app.check.calculateTotal();
            app.render();
        });
    }

    if (Number.isInteger(app._focusVariable)) {
        $html.find(`input.variable-value[data-modifier-index=${app._focusVariable}]`)[0]?.focus();
        app._focusVariable = null;
    }
}

function setChoice(modifier, enabled) {
    if (typeof modifier.setUserChoice === "function") modifier.setUserChoice(enabled);
    else modifier.ignored = !enabled;
}

/**
 * The rows the dialogs' templates render. A modifier that does not count because a better
 * one shares its stack key stays listed and tickable, with a note naming the one kept.
 */
function modifierRowsData(check) {
    const modifiers = check.modifiers;
    for (const modifier of modifiers) {
        if (!modifier.suppressed) {
            modifier.stackHint = "";
            continue;
        }
        const key = modifier.stackKey ?? modifier.slug;
        const kept = modifiers.find((m) => m.enabled && (m.stackKey ?? m.slug) === key);
        modifier.stackHint = localize("PTU.Epopee.Dialog.NotStackingHint", { kept: kept?.label ?? "" });
    }
    return { modifiers };
}

export { activateModifierRows, modifierRowsData };
