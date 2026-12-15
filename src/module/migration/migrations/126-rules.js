import { MigrationBase } from "../base.js";
import { RULES_126 } from "../data/rules-126.js";
import { sameRules, sourceIdOf } from "./118-accuracy.js";

const RULES_SCHEMA_VERSION = 0.126;

/**
 * Epopee: the secondary effects the lot pe-effets-secondaires fixed (Lame d'Air, Storm of
 * Gold, Resonance Beam, Shadow Corruption, Springtide Storm), carried to the copies already
 * on actors, when their rules (and their text) were not edited since they were copied
 * (data/rules-126.js).
 */
class Migration126Rules extends MigrationBase {
    static version = RULES_SCHEMA_VERSION;

    /** @type {MigrationBase['updateItem']} */
    async updateItem(item) {
        if ((Number(item.system?.schema?.version) || 0) >= RULES_SCHEMA_VERSION) return;
        const entry = RULES_126[sourceIdOf(item)];
        if (!entry || !item.system) return;
        if (entry.effect && item.system.effect === entry.effect.from) item.system.effect = entry.effect.to;
        if (!sameRules(item.system.rules, entry.from)) return;
        item.system.rules = foundry.utils.deepClone(entry.to);
    }
}

export { Migration126Rules };
