/**
 * Epopee: what a player sees of a species sheet before the species is in the Pokédex.
 *
 * Each element of the sheet has a minimum Pokédex state for players: always, seen
 * (scanned), owned (captured) or GM only. The GM always sees everything. The table is a
 * world setting, set from the "Fiches d'espèce non scannées" menu.
 *
 * This is on top of the "Dex permissions" setting (metagame.dexPermissions), which still
 * decides whether the Inné and Progression tabs exist at all for a player.
 */
import { DEX_STATES, dexState, sharedDex } from "../dex/shared-dex.js";
import { sluggify } from "../../../util/misc.js";

const SETTING = "speciesVisibility";

/** Minimum Pokédex state of an element, for players. */
export const VISIBILITY_LEVELS = Object.freeze({ always: 0, seen: 1, owned: 2, gm: 3 });

/**
 * The elements of the species sheet, in the order the menu lists them, with their default.
 * Descriptions (The World of Pokémon, Pokédex) and names wait for a scan; game data follows
 * the Dex permissions only.
 */
export const VISIBILITY_ELEMENTS = Object.freeze([
    { key: "name", group: "identity", default: "seen" },
    { key: "sprite", group: "identity", default: "always" },
    { key: "types", group: "identity", default: "seen" },
    { key: "snippet", group: "identity", default: "seen" },
    { key: "description", group: "texts", default: "seen" },
    { key: "notes", group: "texts", default: "seen" },
    { key: "behavior", group: "texts", default: "seen" },
    { key: "diet", group: "texts", default: "seen" },
    { key: "care", group: "texts", default: "seen" },
    { key: "caution", group: "texts", default: "seen" },
    { key: "didYouKnow", group: "texts", default: "seen" },
    { key: "scientific", group: "texts", default: "seen" },
    { key: "habitat", group: "facts", default: "seen" },
    { key: "physical", group: "facts", default: "seen" },
    { key: "breeding", group: "facts", default: "seen" },
    { key: "stats", group: "game", default: "always" },
    { key: "skills", group: "game", default: "always" },
    { key: "capabilities", group: "game", default: "always" },
    { key: "abilities", group: "game", default: "always" },
    { key: "moves", group: "game", default: "always" },
    { key: "evolutions", group: "game", default: "always" },
    { key: "evolutionNames", group: "game", default: "seen" }
]);

export function defaultVisibility() {
    return Object.fromEntries(VISIBILITY_ELEMENTS.map((element) => [element.key, element.default]));
}

export function registerSpeciesVisibilitySetting() {
    game.settings.register("pe", SETTING, {
        name: "PTU.Epopee.SpeciesVisibility.Name",
        scope: "world",
        config: false,
        type: Object,
        default: defaultVisibility(),
        onChange: () => {
            for (const app of Object.values(ui.windows)) {
                if (app?.item?.type === "species" && app.rendered) app.render(false);
            }
        }
    });
}

/** The table in force: the defaults, with what the GM changed. */
export function visibilityTable() {
    let stored = {};
    try {
        stored = game.settings.get("pe", SETTING) ?? {};
    } catch (_error) {
        stored = {};
    }
    const table = defaultVisibility();
    for (const key of Object.keys(table)) {
        if (stored[key] in VISIBILITY_LEVELS) table[key] = stored[key];
    }
    return table;
}

/** The Pokédex slug of a species document or index entry. */
export function speciesDexSlug(species) {
    if (!species) return "";
    if (species.dexSlug) return species.dexSlug;
    return sluggify(species.peBaseName ?? species._source?.name ?? species.name ?? "");
}

/**
 * What a user may not see of a species, as `{element: true}` (empty for a GM).
 * @param {object} species an Item or an index entry
 * @param {{user?: User, dex?: object, table?: object}} [options]
 */
export function hiddenElements(species, { user = game.user, dex = sharedDex(), table = visibilityTable() } = {}) {
    if (user?.isGM) return {};
    const state = dexState(speciesDexSlug(species), dex);
    return hiddenForState(state, table);
}

/** Pure part of hiddenElements, tested without Foundry. */
export function hiddenForState(state, table = defaultVisibility()) {
    const hidden = {};
    for (const [key, level] of Object.entries(table)) {
        const needed = VISIBILITY_LEVELS[level] ?? 0;
        if (needed > (Number(state) || DEX_STATES.UNKNOWN)) hidden[key] = true;
    }
    return hidden;
}
