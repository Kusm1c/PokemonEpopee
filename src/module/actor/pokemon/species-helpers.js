/**
 * Epopee: what the sheet, the level-up window and the actor share when a Pokémon changes
 * species: the stages of its line, a species' default images and token size, and matching
 * an owned item against a species' ability / capability / move entry.
 */
import { PokemonGenerator } from "./generator.js";
import { namesForUuid } from "../../system/content-i18n.js";
import { formatSlug, sluggify } from "../../../util/misc.js";
import { describePredicate, stagePredicate } from "./evolution.js";

/** The name of a compendium document, read from the index already in memory. */
function compendiumName(uuid) {
    if (!uuid) return null;
    try { return fromUuidSync(uuid, { strict: false })?.name ?? null; }
    catch { return null; }
}

/** The display name of a species entry (ability, capability, move or evolution stage). */
function entryName(entry) {
    return compendiumName(entry?.uuid) || formatSlug(entry?.slug ?? "");
}

/** The stages of a species' line, one per slug. */
function speciesStages(species) {
    const seen = new Set();
    return (species?.system?.evolutions ?? []).filter((stage) => {
        if (!stage?.slug || seen.has(stage.slug)) return false;
        seen.add(stage.slug);
        return true;
    });
}

/** "Herbizarre (niv. 15, Female)": a stage's name with what it takes to reach it. */
function stageLabel(stage) {
    const requirements = [];
    if (Number(stage.level) > 1) requirements.push(game.i18n.format("PTU.SpeciesDiff.FromLevel", { level: stage.level }));
    for (const restriction of stage.other?.restrictions ?? []) {
        if (restriction && restriction !== "Null") requirements.push(restriction);
    }
    requirements.push(...describePredicate(stagePredicate(stage), (key, data) => game.i18n.format(key, data)));
    const name = entryName(stage);
    return requirements.length ? `${name} (${requirements.join(", ")})` : name;
}

/**
 * A species' default sprite and token image for this Pokémon (gender, shiny). Both are
 * null when the image directory holds nothing for it.
 */
async function getSpeciesImages(species, { gender, shiny } = {}) {
    const img = await PokemonGenerator.getImage(species, { gender: gender || undefined, shiny: !!shiny });
    if (!img) return { img: null, tokenImg: null };

    const tokenExtension = game.settings.get("pe", "generation.defaultTokenImageExtension");
    const { sprite } = species.system;
    if (img.endsWith(tokenExtension) || [sprite?.default, sprite?.shiny].includes(img)) return { img, tokenImg: img };
    const actorExtension = game.settings.get("pe", "generation.defaultImageExtension");
    return { img, tokenImg: img.replace(actorExtension, tokenExtension) };
}

/** The token footprint of a size class. */
function tokenSize(sizeClass) {
    switch (sizeClass) {
        case "Tiny": return { width: 0.5, height: 0.5 };
        case "Large": return { width: 2, height: 2 };
        case "Huge": return { width: 3, height: 3 };
        case "Gigantic": return { width: 4, height: 4 };
        default: return { width: 1, height: 1 };
    }
}

/**
 * Is this owned item the one a species entry names? The compendium it came from is the
 * safest answer: an item's slug follows its (translated) name when it stores none.
 */
function matchesEntry(item, entry) {
    if (!item || !entry) return false;
    const sources = [item._stats?.compendiumSource, item.flags?.core?.sourceId].filter(Boolean);
    if (entry.uuid && sources.includes(entry.uuid)) return true;
    if (entry.slug && item.slug === entry.slug) return true;
    // Every name of the entry counts (stored, French, English: see content-i18n.js).
    const names = namesForUuid(entry.uuid);
    if (!names.length) {
        const name = compendiumName(entry.uuid);
        if (name) names.push(name);
    }
    const own = new Set([item.name, item._source?.name].filter(Boolean).map((n) => sluggify(n)));
    return names.some((name) => own.has(sluggify(name)));
}

export { compendiumName, entryName, speciesStages, stageLabel, getSpeciesImages, tokenSize, matchesEntry };
