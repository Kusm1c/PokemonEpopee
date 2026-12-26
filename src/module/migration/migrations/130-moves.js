import { MigrationBase } from "../base.js";
import { MODERATE_130, POWERFUL_130, RULES_130 } from "../data/moves-130.js";
import { sameRules, sourceIdOf } from "./118-accuracy.js";

const MOVES_SCHEMA_VERSION = 0.130;
const STRENGTH = /^(puissante?|powerful|mod[ée]r[ée]e?|moderate)$/i;

/** Has a person switched one of these rules off, or written their own? Then the move is theirs. */
const untouched = (rules, from) => sameRules(rules, from);

/**
 * Epopee: the automations of the lot pe-capacites-auto (MoveEffect, MoveVariant, MoveDamageBase) and
 * the keywords of pe-puissance-modere, carried to the copies already on actors.
 *
 * The rules only change on a copy whose rules are still those of the old compendium ; a move that
 * says Puissant or Modéré already keeps what it says. "Rétablir les règles d'origine", in the Rules
 * tab, brings the compendium's back on the others.
 */
class Migration130Moves extends MigrationBase {
    static version = MOVES_SCHEMA_VERSION;

    /** @type {MigrationBase['updateItem']} */
    async updateItem(item) {
        if (item.type !== "move" || !item.system) return;
        if ((Number(item.system.schema?.version) || 0) >= MOVES_SCHEMA_VERSION) return;
        const id = sourceIdOf(item);

        const entry = RULES_130[id];
        if (entry && untouched(item.system.rules, entry.from)) item.system.rules = foundry.utils.deepClone(entry.to);

        const keywords = Array.isArray(item.system.keywords) ? item.system.keywords : [];
        const word = POWERFUL_130.has(id) ? "Puissant" : MODERATE_130.has(id) ? "Modéré" : null;
        if (word && !keywords.some((k) => STRENGTH.test(String(k).trim()))) item.system.keywords = [...keywords, word];
    }
}

export { Migration130Moves };
