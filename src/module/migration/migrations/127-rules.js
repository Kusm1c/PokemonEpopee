import { MigrationBase } from "../base.js";
import { RULES_127 } from "../data/rules-127.js";
import { sameRules, sourceIdOf } from "./118-accuracy.js";

const RULES_SCHEMA_VERSION = 0.127;

/**
 * Epopee: the critical and effect ranges the lot pe-critique-portee fixed, carried to the copies
 * already on actors, when their rules (and their text) were not edited since they were copied
 * (data/rules-127.js).
 */
class Migration127Rules extends MigrationBase {
    static version = RULES_SCHEMA_VERSION;

    /** @type {MigrationBase['updateItem']} */
    async updateItem(item) {
        if ((Number(item.system?.schema?.version) || 0) >= RULES_SCHEMA_VERSION) return;
        const entry = RULES_127[sourceIdOf(item)];
        if (!entry || !item.system) return;
        if (entry.effect && item.system.effect === entry.effect.from) item.system.effect = entry.effect.to;
        if (!sameRules(item.system.rules, entry.from)) return;
        item.system.rules = foundry.utils.deepClone(entry.to);
    }
}

export { Migration127Rules };
