/**
 * Epopee: the Modifier penalty of the Fatigue (Attrition rules), applied while the actor
 * data is prepared. The actions that add or clear it live in quick-actions.js.
 *
 * "COMPLÈTE : -25 à tous ses Modifiers (Initiative, Stat, Crit Range, Effect Range, Skill,
 * Damage Reductions)." The losses stack from day to day and last until the next Repos
 * Complet. The stack is kept on the actor as `flags.pe.fatigue.modifier` (a positive
 * number) - not as an Effect, so "Soigner" does not clear it.
 *
 * Kept apart from quick-actions.js so the actor documents import nothing of the UI.
 */

import { localize } from "../i18n.js";

/**
 * The Modifiers of the Mechanics tab the Fatigue lowers, as paths under
 * `system.modifiers`. Précision (acBonus) is not in the rule's list.
 */
const FATIGUE_MODIFIER_PATHS = [
    "initiative",
    "critRange",
    "effectRange",
    "skillBonus",
    "damageReduction.physical",
    "damageReduction.special"
];

/* -------------------------------------------- */
/*  Fatigue penalty (data preparation)          */
/* -------------------------------------------- */

/** The stacked Fatigue penalty of an actor, as a positive number. */
function fatiguePenalty(actor) {
    const value = Number(actor?.flags?.pe?.fatigue?.modifier ?? 0);
    return Number.isFinite(value) && value > 0 ? value : 0;
}

/**
 * Take the Fatigue penalty off the Modifiers. Called by the actor documents in
 * prepareDerivedData, before the Modifier totals are summed. The change is logged in
 * `system.changes` so the Modifier's tooltip says where the malus comes from.
 * @param {Actor} actor
 */
function applyFatiguePenalty(actor) {
    const penalty = fatiguePenalty(actor);
    if (!penalty) return;

    const modifiers = actor.system?.modifiers;
    if (!modifiers) return;

    actor.system.changes ??= {};
    const source = localize("PTU.Epopee.QuickActions.Fatigue.Source");

    for (const path of FATIGUE_MODIFIER_PATHS) {
        const entry = foundry.utils.getProperty(modifiers, path);
        if (!entry || typeof entry !== "object") continue;
        entry.mod = (Number(entry.mod) || 0) - penalty;

        const changePath = `system.modifiers.${path}.mod`;
        const changes = (actor.system.changes[changePath] ??= {});
        changes["pe-fatigue"] = { mode: "add", value: -penalty, source };
    }
}


export { FATIGUE_MODIFIER_PATHS, fatiguePenalty, applyFatiguePenalty };
