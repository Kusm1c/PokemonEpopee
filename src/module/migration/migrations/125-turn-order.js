import { MigrationBase } from "../base.js";
import { TURN_ORDER_125 } from "../data/turn-order-125.js";
import { sameRules, sourceIdOf } from "./118-accuracy.js";

const TURN_ORDER_SCHEMA_VERSION = 0.125;

/**
 * Epopee: what the lot pe-initiative gave the Capacités, Talents, Traits and objects that
 * move someone in the turn order, carried to the copies already on actors: what they do
 * (`flags.pe.turnAction`), their Effect, and - when not edited since they were copied -
 * their text and their rules.
 */
class Migration125TurnOrder extends MigrationBase {
    static version = TURN_ORDER_SCHEMA_VERSION;

    /** @type {MigrationBase['updateItem']} */
    async updateItem(item) {
        if ((Number(item.system?.schema?.version) || 0) >= TURN_ORDER_SCHEMA_VERSION) return;
        const entry = TURN_ORDER_125[sourceIdOf(item)];
        if (!entry || !item.system) return;

        if (entry.turnAction) {
            item.flags ??= {};
            item.flags.pe ??= {};
            item.flags.pe.turnAction ??= entry.turnAction;
            if (entry.turnThreshold) item.flags.pe.turnThreshold ??= entry.turnThreshold;
        }
        if (entry.referenceEffect) item.system.referenceEffect ||= entry.referenceEffect;
        if (entry.effect && item.system.effect === entry.effect.from) item.system.effect = entry.effect.to;
        if (entry.rules && sameRules(item.system.rules, entry.rules.from)) {
            item.system.rules = foundry.utils.deepClone(entry.rules.to);
        }
    }
}

export { Migration125TurnOrder };
