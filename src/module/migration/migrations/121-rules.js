import { MigrationBase } from "../base.js";
import { RULES_121 } from "../data/rules-121.js";
import { sameRules, sourceIdOf } from "./118-accuracy.js";

const RULES_SCHEMA_VERSION = 0.121;

/**
 * Epopee: rules the lot pe-bdd-choix gave compendium Moves after schema 0.120 - the Damage
 * Base choices of the roll dialog (RollOption `toggleable` + FlatModifier on
 * `<id>-damage-base`), the counters of Damage Base (ApplyEffect on `-damage-dealt`, a
 * FlatModifier reading the counter, RemoveEffect on `-missed`).
 *
 * As Migration120: an item already on an actor gets the new rules when it was copied from
 * one of those documents and its rules were not edited since (data/rules-121.js).
 */
class Migration121Rules extends MigrationBase {
    static version = RULES_SCHEMA_VERSION;

    /** @type {MigrationBase['updateItem']} */
    async updateItem(item) {
        if ((Number(item.system?.schema?.version) || 0) >= RULES_SCHEMA_VERSION) return;
        const entry = RULES_121[sourceIdOf(item)];
        if (!entry || !item.system) return;
        if (!sameRules(item.system.rules, entry.from)) return;
        item.system.rules = foundry.utils.deepClone(entry.to);
    }
}

export { Migration121Rules };
