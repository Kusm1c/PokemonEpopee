import { MigrationBase } from "../base.js";
import { ACCURACY_118 } from "../data/accuracy-118.js";

const ACCURACY_SCHEMA_VERSION = 0.118;

/** Rules compared without key order, and without the keys left empty (`priority: null`). */
function normalize(value) {
    if (Array.isArray(value)) return value.map(normalize);
    if (value && typeof value === "object") {
        return Object.fromEntries(Object.keys(value).sort()
            .filter((key) => value[key] !== null && value[key] !== undefined)
            .map((key) => [key, normalize(value[key])]));
    }
    return value;
}

function sameRules(a, b) {
    return JSON.stringify(normalize(a ?? [])) === JSON.stringify(normalize(b ?? []));
}

/** The compendium document an item was copied from: its id, or its own. */
function sourceIdOf(source) {
    const sourceId = source?.flags?.core?.sourceId ?? source?._stats?.compendiumSource ?? "";
    return String(sourceId).split(".").at(-1) || source?._id || "";
}

/**
 * Epopee: PTR's accuracy modifiers on the d100. A move or a short-lived gain gives MdS de
 * Précision (PRE) - a die each on the roll; a lasting bonus modifies the stat, x5.
 *
 * The compendiums are fixed by the lot pe-v3. An item already on an actor gets the same
 * rules when it was copied from one of those documents and its rules were not edited
 * since (data/accuracy-118.js holds both versions). Anything else is left as it is.
 */
class Migration118Accuracy extends MigrationBase {
    static version = ACCURACY_SCHEMA_VERSION;

    /** @type {MigrationBase['updateItem']} */
    async updateItem(item) {
        if ((Number(item.system?.schema?.version) || 0) >= ACCURACY_SCHEMA_VERSION) return;
        const entry = ACCURACY_118[sourceIdOf(item)];
        if (!entry || !item.system) return;
        if (!sameRules(item.system.rules, entry.from)) return;
        item.system.rules = foundry.utils.deepClone(entry.to);
    }
}

export { Migration118Accuracy, sameRules, sourceIdOf };
