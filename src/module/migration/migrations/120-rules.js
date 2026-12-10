import { MigrationBase } from "../base.js";
import { RULES_120 } from "../data/rules-120.js";
import { sameRules, sourceIdOf } from "./118-accuracy.js";

const RULES_SCHEMA_VERSION = 0.120;

/**
 * Epopee: rules the lot pe-motivation-atout gave compendium documents after schema 0.119 -
 * Motivation Solaire (+20 to the [QUÊTE] trainings, for the Trainer's Pokémon) and Atout
 * (a Compteur d'Atout once the attack is resolved, +2 to its Damage Base each).
 *
 * As Migration119: an item already on an actor gets the new rules when it was copied from
 * one of those documents and its rules were not edited since (data/rules-120.js).
 */
class Migration120Rules extends MigrationBase {
    static version = RULES_SCHEMA_VERSION;

    /** @type {MigrationBase['updateItem']} */
    async updateItem(item) {
        if ((Number(item.system?.schema?.version) || 0) >= RULES_SCHEMA_VERSION) return;
        const entry = RULES_120[sourceIdOf(item)];
        if (!entry || !item.system) return;
        if (!sameRules(item.system.rules, entry.from)) return;
        item.system.rules = foundry.utils.deepClone(entry.to);
    }
}

export { Migration120Rules };
