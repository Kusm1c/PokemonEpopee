import { fixAssetPath } from "../../util/asset-paths.js";

/** Put the right image path on whatever is created from data naming the old one. */
function fixSource(document, paths) {
    const changes = {};
    for (const path of paths) {
        const value = foundry.utils.getProperty(document._source, path);
        const fixed = fixAssetPath(value);
        if (fixed !== value) changes[path] = fixed;
    }
    if (Object.keys(changes).length) document.updateSource(changes);
}

export const AssetPathHooks = {
    listen() {
        Hooks.on("preCreateItem", (item) => fixSource(item, ["img"]));
        Hooks.on("preCreateMacro", (macro) => fixSource(macro, ["img"]));
        Hooks.on("preCreateToken", (token) => fixSource(token, ["texture.src"]));
        Hooks.on("preCreateActor", (actor) => {
            fixSource(actor, ["img", "prototypeToken.texture.src"]);
            // Items created along with their actor fire no hook of their own.
            for (const item of actor.items) fixSource(item, ["img"]);
        });
        Hooks.on("preCreateRollTable", (table) => {
            fixSource(table, ["img"]);
            for (const result of table.results) fixSource(result, ["img"]);
        });
        // Compendium windows are drawn from the index, not from the documents.
        Hooks.once("ready", () => {
            for (const pack of game.packs) {
                if (pack.metadata.packageName !== "pe") continue;
                for (const entry of pack.index) {
                    if (entry.img) entry.img = fixAssetPath(entry.img);
                }
            }
        });
    }
};
