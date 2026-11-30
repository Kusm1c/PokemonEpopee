import { MigrationBase } from "../base.js";
import { D100_SCHEMA_VERSION, convertActorToD100, convertItemToD100 } from "../d100.js";

/**
 * Epopee: the last d20 values become d100 values - ApplyEffect thresholds ("on 18+" ->
 * 85), moves' AC 1-9, crit and effect range bonuses (+2 -> +10). See ../d100.js.
 *
 * An item already at 0.116 - copied from the updated compendium - is skipped, so nothing
 * is converted twice.
 */
export class Migration116D100 extends MigrationBase {
    static version = D100_SCHEMA_VERSION;

    /** @type {MigrationBase['updateActor']} */
    async updateActor(actor) {
        if ((Number(actor.system?.schema?.version) || 0) >= D100_SCHEMA_VERSION) return;
        convertActorToD100(actor);
    }

    /** @type {MigrationBase['updateItem']} */
    async updateItem(item) {
        if ((Number(item.system?.schema?.version) || 0) >= D100_SCHEMA_VERSION) return;
        convertItemToD100(item);
    }
}
