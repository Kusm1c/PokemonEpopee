import { MigrationBase } from "../base.js";
import { CLASSES_122 } from "../data/classes-122.js";
import { sourceIdOf } from "./118-accuracy.js";

const CLASS_NAMES_SCHEMA_VERSION = 0.123;

/**
 * Epopee: Class names lose the "00 - " that 0.122 (or the lot pe-classes-numerotation) gave
 * them; only the Trait with no prerequisite keeps that number. A Class renamed by hand is
 * left as it is.
 */
class Migration123ClassNames extends MigrationBase {
    static version = CLASS_NAMES_SCHEMA_VERSION;

    /** @type {MigrationBase['updateItem']} */
    async updateItem(item) {
        if (item.type !== "feat") return;
        if ((Number(item.system?.schema?.version) || 0) >= CLASS_NAMES_SCHEMA_VERSION) return;
        const entry = CLASSES_122[sourceIdOf(item)];
        if (entry?.kind !== "class") return;
        if (item.name === entry.name || item.name?.startsWith(`${entry.name} (`)) {
            item.name = entry.from + item.name.slice(entry.name.length);
        }
    }
}

export { Migration123ClassNames };
