import { MigrationBase } from "../base.js";
import { ESQUIVE_SCHEMA_VERSION, convertActorEvasionToEsquive, convertItemEvasionToEsquive } from "../d100.js";

/**
 * Epopee: PTR's Physical / Special / Speed Evasion modifiers, which the d100 accuracy
 * check never read, become one Évasion (ÉVA) modifier - the highest of the values an
 * effect applied, on the d100 (+1 -> +5). See ../d100.js.
 *
 * An item already at 0.117 - copied from the updated compendium - is skipped.
 */
export class Migration117Esquive extends MigrationBase {
    static version = ESQUIVE_SCHEMA_VERSION;

    /** @type {MigrationBase['updateActor']} */
    async updateActor(actor) {
        if ((Number(actor.system?.schema?.version) || 0) >= ESQUIVE_SCHEMA_VERSION) return;
        convertActorEvasionToEsquive(actor);
    }

    /** @type {MigrationBase['updateItem']} */
    async updateItem(item) {
        if ((Number(item.system?.schema?.version) || 0) >= ESQUIVE_SCHEMA_VERSION) return;
        convertItemEvasionToEsquive(item);
    }
}
