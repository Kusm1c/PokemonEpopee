import { MigrationBase } from "../base.js";
import { RULES_119 } from "../data/rules-119.js";
import { sameRules, sourceIdOf } from "./118-accuracy.js";

const RULES_SCHEMA_VERSION = 0.119;

/**
 * Epopee: rules the lot pe-v3 gave compendium documents after schema 0.118 - Frost Slash,
 * whose Pass Move use the player ticks in the accuracy roll dialog (a toggleable
 * RollOption: crit on 85+ as a Pass Move, Freeze on 90+ otherwise).
 *
 * As Migration118: an item already on an actor gets the new rules when it was copied from
 * one of those documents and its rules were not edited since (data/rules-119.js).
 */
class Migration119Rules extends MigrationBase {
    static version = RULES_SCHEMA_VERSION;

    /** @type {MigrationBase['updateItem']} */
    async updateItem(item) {
        if ((Number(item.system?.schema?.version) || 0) >= RULES_SCHEMA_VERSION) return;
        const entry = RULES_119[sourceIdOf(item)];
        if (!entry || !item.system) return;
        if (!sameRules(item.system.rules, entry.from)) return;
        item.system.rules = foundry.utils.deepClone(entry.to);
    }
}

export { Migration119Rules };
