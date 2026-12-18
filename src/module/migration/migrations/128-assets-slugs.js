import { MigrationBase } from "../base.js";
import { fixAssetPath } from "../../../util/asset-paths.js";

/** The species and condition sheets had two fields of the same name: a list got stored. */
function firstText(value) {
    if (!value || typeof value !== "object") return value;
    return Object.values(value).find((v) => typeof v === "string" && v.length) ?? null;
}

function fixKey(object, key) {
    if (object?.[key]) object[key] = fixAssetPath(object[key]);
}

/**
 * Epopee: images moved under `static/` in what is already in the world, and the slugs and
 * sources stored as lists brought back to a text.
 */
class Migration128AssetsSlugs extends MigrationBase {
    static version = 0.128;

    /** @type {MigrationBase['updateActor']} */
    async updateActor(actor) {
        fixKey(actor, "img");
        fixKey(actor.prototypeToken?.texture, "src");
    }

    /** @type {MigrationBase['updateItem']} */
    async updateItem(item) {
        fixKey(item, "img");
        const system = item.system;
        if (!system) return;
        if (system.slug && typeof system.slug === "object") system.slug = firstText(system.slug);
        if (system.source?.value && typeof system.source.value === "object") {
            system.source.value = firstText(system.source.value) ?? "";
        }
    }

    /** @type {MigrationBase['updateToken']} */
    async updateToken(token) {
        fixKey(token.texture, "src");
    }

    /** @type {MigrationBase['updateTable']} */
    async updateTable(table) {
        fixKey(table, "img");
        for (const result of table.results ?? []) fixKey(result, "img");
    }

    /** @type {MigrationBase['updateMacro']} */
    async updateMacro(macro) {
        fixKey(macro, "img");
    }
}

export { Migration128AssetsSlugs };
