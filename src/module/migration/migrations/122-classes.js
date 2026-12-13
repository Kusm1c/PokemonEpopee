import { MigrationBase } from "../base.js";
import { CLASSES_122 } from "../data/classes-122.js";
import { sourceIdOf } from "./118-accuracy.js";

const CLASSES_SCHEMA_VERSION = 0.122;

/**
 * Epopee: what the lot pe-classes-numerotation changed on the base Classes, carried to the
 * copies already on actors: Traits numbered in their name, Classes taking no slot and
 * listing their Traits by unlock condition, Trait Capacities of type Untyped that say their
 * Class. A name, description or type edited since it was copied is left as it is.
 */
class Migration122Classes extends MigrationBase {
    static version = CLASSES_SCHEMA_VERSION;

    /** @type {MigrationBase['updateItem']} */
    async updateItem(item) {
        if ((Number(item.system?.schema?.version) || 0) >= CLASSES_SCHEMA_VERSION) return;
        const entry = CLASSES_122[sourceIdOf(item)];
        if (!entry || !item.system) return;

        if (entry.kind === "move") {
            if (item.type !== "move") return;
            if (item.system.type === "Normal") item.system.type = "Untyped";
            item.flags ??= {};
            item.flags.pe ??= {};
            item.flags.pe.traitClass ??= entry.traitClass;
            return;
        }

        if (item.type !== "feat") return;
        // "Sensibilité Esthétique (Beauté)": the choice added after the name is kept.
        if (item.name === entry.from || item.name?.startsWith(`${entry.from} (`)) {
            item.name = entry.name + item.name.slice(entry.from.length);
        }
        if (entry.kind === "class") {
            item.system.slug ||= entry.slug;
            item.system.free = true;
            if (item.system.effect === entry.effectFrom) item.system.effect = entry.effectTo;
        }
    }
}

export { Migration122Classes };
