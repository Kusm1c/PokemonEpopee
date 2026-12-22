import { sluggify, findItemInCompendium } from '../../../util/misc.js';
import { PTUItem } from '../index.js';

/**
 * The order of a species' `system` data, the same as the schema of `template.json` and as the lots
 * (scripts/species/normalize-species-json.mjs): who it is first (slug, number, form), then its texts, what it
 * looks like, its numbers, how it moves and breeds, and lastly what it learns. Keys not listed follow, in
 * the order they were given.
 */
const SPECIES_SYSTEM_ORDER = Object.freeze([
    "slug", "number", "form", "source", "sprite", "schema", "snippet", "dexentry", "research", "gameplay",
    "types", "stats", "skills", "capabilities", "size", "breeding", "diet", "habitats",
    "abilities", "moves", "evolutions", "keywords", "rules"
]);

/** A copy of a species' `system` with its keys in SPECIES_SYSTEM_ORDER. */
function orderSpeciesSystem(system = {}) {
    const ordered = {};
    for (const key of SPECIES_SYSTEM_ORDER) if (key in system) ordered[key] = system[key];
    for (const key of Object.keys(system)) if (!(key in ordered)) ordered[key] = system[key];
    return ordered;
}

class PTUSpecies extends PTUItem {
    /**
     * The stable, untranslated slug that evolution lists and code refer to: "Roucool" is
     * `pidgey`. It is not unique, as a Mega form shares the slug of its base species.
     *
     * If the species' own entry in its evolution list follows its name instead (a list
     * edited from the sheet, or a mistyped stored slug), that entry wins, so that the
     * species can still find itself in the list.
     */
    get slug() {
        const stored = super.slug;
        const stages = this.system?.evolutions;
        if (!Array.isArray(stages) || stages.some(e => e.slug === stored)) return stored;
        return stages.some(e => e.slug === this.dexSlug) ? this.dexSlug : stored;
    }

    /**
     * This species' entry in a Trainer's Dex, which is what `system.dex` stores. Built from
     * the name so that each form keeps its own entry, unlike `slug`.
     */
    get dexSlug() {
        return sluggify(this._source?.name ?? this.name);
    }

    getImagePath({ gender = game.i18n.localize("PTU.Male"), shiny = false, extension = game.settings.get("pe", "generation.defaultImageExtension"), suffix = "" }={}) {
        const path = game.settings.get("pe", "generation.defaultImageDirectory");
        const useName = game.settings.get("pe", "generation.defaultPokemonImageNameType");
        const femaleTag = gender.toLowerCase() == "female" ? "f" : "";
        const shinyTag = shiny ? "s" : "";

        return `${path.startsWith('/') ? "" : "/"}${path}${path.endsWith('/') ? "" : "/"}${useName ? this.dexSlug : Handlebars.helpers.lpad(this.system.number, 3, 0)}${femaleTag}${shinyTag}${this.system.form ? ("_" + this.system.form) : ""}${suffix ?? ""}${extension.startsWith('.') ? "" : "."}${extension}`;
    }

    static async convertToPTUSpecies(speciesData, options = {}) {
        // Epopee: the name comes first, then the type and the image; `system` is put in SPECIES_SYSTEM_ORDER at the end.
        const data = { name: Handlebars.helpers.capitalize(speciesData._id), type: "species", img: "/systems/pe/static/css/images/icons/dex_icon.png", folder: "5Jvv9TXViaCrDerw", ...options, system: {} };

        data.system.slug = sluggify(data.name);
        data.system.number = Number(speciesData.number);

        if (data.system.slug.includes("alolan")) {
            data.system.form = "alolan";
        }
        if (data.system.slug.includes("galarian")) {
            data.system.form = "galarian";
        }
        if (data.system.slug.includes("Hisuian")) {
            data.system.form = "hisuian";
        }

        data.system.stats = {
            hp: speciesData["Base Stats"]["HP"],
            atk: speciesData["Base Stats"]["Attack"],
            def: speciesData["Base Stats"]["Defense"],
            spatk: speciesData["Base Stats"]["Special Attack"],
            spdef: speciesData["Base Stats"]["Special Defense"],
            spd: speciesData["Base Stats"]["Speed"]
        }
        data.system.types = speciesData.Type;

        data.system.abilities = {};
        for (const [tier, abilities] of Object.entries(speciesData.Abilities)) {
            data.system.abilities[tier.toLowerCase()] = [];
            for (const ability of abilities) {
                data.system.abilities[tier.toLowerCase()].push({
                    slug: sluggify(ability),
                    uuid: (await findItemInCompendium({ type: 'ability', name: ability }))?.uuid
                });
            }
        }

        data.system.evolutions = [];
        for (const evolution of speciesData.Evolution) {
            data.system.evolutions.push({
                uuid: (await findItemInCompendium({ type: 'species', name: evolution[1] }))?.uuid,
                slug: sluggify(evolution[1]),
                level: isNaN(Number(evolution[2])) ? 1 : Number(evolution[2]),
                other: {
                    restrictions: evolution[3] == "Null" ? [] : [evolution[3]],
                    evolutionItem: undefined
                }
            });
        }

        data.system.size = {
            height: Number(speciesData["Height"]),
            weight: Number(speciesData["Weight"]),
            sizeClass: speciesData["Size Class"],
            weightClass: Number(speciesData["Capabilities"]["Weight Class"])
        }

        data.system.breeding = {
            genderRatio: Number(speciesData["Breeding Information"]["Gender Ratio"]),
            eggGroups: speciesData["Breeding Information"]["Egg Group"],
            hatchRate: Number(speciesData["Breeding Information"]["Average Hatch Rate"]),
        }

        data.system.diet = speciesData["Diet"];
        data.system.habitats = speciesData["Habitat"];

        data.system.capabilities = {};
        for (const [key, value] of Object.entries(speciesData["Capabilities"])) {
            if (key == "Weight Class") continue;
            if (key == "Other") {
                data.system.capabilities.other = [];
                for (const capability of value) {
                    data.system.capabilities.other.push({
                        slug: sluggify(capability),
                        uuid: (await findItemInCompendium({ type: 'capability', name: capability }))?.uuid
                    });
                };
                continue;
            }
            data.system.capabilities[sluggify(key, { camel: 'dromedary' })] = value;
        }

        data.system.moves = {
            level: [],
            machine: [],
            egg: [],
            tutor: [],
        }

        for (const move of speciesData["Level Up Move List"]) {
            data.system.moves.level.push({
                uuid: (await findItemInCompendium({ type: 'move', name: move.Move }))?.uuid,
                slug: sluggify(move.Move),
                level: move.Level,
            })
        }
        if (speciesData["TM Move List"]?.length > 0) {
            for (const tmNumber of speciesData["TM Move List"]) {
                if(isNaN(Number(tmNumber))) continue;
                // Epopee: CT/CS and tutor moves are one list, "Capacités de Maîtrise" (moves.tutor).
                data.system.moves.tutor.push({
                    uuid: (await findItemInCompendium({ type: 'move', name: CONFIG.PTU.data.tmData.get(tmNumber + "") }))?.uuid,
                    slug: sluggify(CONFIG.PTU.data.tmData.get(tmNumber + "")),
                });
            };
        }

        if (speciesData["Egg Move List"]?.length > 0) {
            for (const move of speciesData["Egg Move List"]) {
                data.system.moves.egg.push({
                    uuid: (await findItemInCompendium({ type: 'move', name: move }))?.uuid,
                    slug: sluggify(move),
                })
            }
        }

        if (speciesData["Tutor Move List"]?.length > 0) {
            for (const move of speciesData["Tutor Move List"]) {
                if (data.system.moves.tutor.some(m => m.slug === sluggify(move.replace("(N)", "").trim()))) continue;
                data.system.moves.tutor.push({
                    uuid: (await findItemInCompendium({ type: 'move', name: move.replace("(N)", "").trim() }))?.uuid,
                    slug: sluggify(move),
                })
            }
        }

        data.system.skills = {}
        for (const [key, value] of Object.entries(speciesData["Skills"])) {
            data.system.skills[sluggify(key, { camel: 'dromedary' })] = {
                value: value.Dice,
                modifier: value.Mod
            };
        }

        data.system = orderSpeciesSystem(data.system);

        if (options?.prepareOnly) return data;
        return Item.create(data);
    }
}

export { PTUSpecies, SPECIES_SYSTEM_ORDER, orderSpeciesSystem }