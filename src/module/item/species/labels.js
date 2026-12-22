/**
 * Epopee: how a species' descriptive data reads on its sheet, in the Pokédex and in
 * tooltips - vocabulary in the player's language, flavour text in airy paragraphs.
 *
 * The species data keeps PTR's English terms ("Forest", "Herbivore", "Water 1"); they are
 * only translated for display. A term the tables do not know is shown as stored.
 */
import { localize } from "../../i18n.js";

const HABITAT_FR = {
    forest: "Forêt", forrest: "Forêt", "temperate-forest": "Forêt tempérée", grassland: "Prairie", grasslands: "Prairie",
    grasland: "Prairie", field: "Champs", plains: "Plaines", mountain: "Montagne", mountains: "Montagne",
    cave: "Grotte", caves: "Grotte", underground: "Souterrain", urban: "Ville", industrial: "Zone industrielle",
    rainforest: "Jungle", ocean: "Océan", oceans: "Océan", beach: "Plage", desert: "Désert", badland: "Terres arides",
    freshwater: "Eau douce", fresh: "Eau douce", river: "Rivière", tundra: "Toundra", taiga: "Taïga",
    arctic: "Arctique", marsh: "Marais", "marsh,": "Marais", wetland: "Marais", wetlands: "Marais",
    ruins: "Ruines", sky: "Ciel", volcanos: "Volcan", polluted: "Zone polluée", space: "Espace",
    "ultra space": "Ultra-Espace", "non-space": "Hors de l'espace", any: "Partout"
};

const DIET_FR = {
    herbivore: "Herbivore", omnivore: "Omnivore", omnivores: "Omnivore", carnivore: "Carnivore",
    phototroph: "Phototrophe", terravore: "Terravore", ergovore: "Ergovore", illumivore: "Illumivore",
    radiovore: "Radiovore", auravore: "Auravore", "filter feeder": "Filtreur", filter: "Filtreur",
    detritivore: "Détritivore", nullivore: "Nullivore", nulivore: "Nullivore", unknown: "Inconnu"
};

const EGG_FR = {
    monster: "Monstrueux", "water 1": "Aquatique 1", "water 2": "Aquatique 2", "water 3": "Aquatique 3",
    bug: "Insectoïde", flying: "Aérien", field: "Terrestre", fairy: "Féerique", grass: "Végétal", plant: "Végétal",
    humanshape: "Humanoïde", "human-like": "Humanoïde", mineral: "Minéral", indeterminate: "Amorphe",
    amorphous: "Amorphe", ditto: "Métamorph", dragon: "Draconique", none: "Inconnu", undiscovered: "Inconnu",
    unknown: "Inconnu", genderless: "Asexué"
};

const isFrench = () => String(game.i18n?.lang ?? "fr").startsWith("fr");

/** A list field that some species store as a comma-separated string. */
export function asList(value) {
    return (Array.isArray(value) ? value : String(value ?? "").split(","))
        .map((v) => String(v).trim()).filter(Boolean);
}

function translate(table, values) {
    const out = [];
    for (const value of asList(values)) {
        const label = isFrench() ? table[value.toLowerCase()] ?? value : value;
        if (!out.includes(label)) out.push(label);
    }
    return out;
}

export const habitatLabels = (values) => translate(HABITAT_FR, values);
export const dietLabels = (values) => translate(DIET_FR, values);

/** Spellings of a diet that stand for the same one (the key of its tooltip: `PTU.Epopee.SpeciesSheet.DietHelp.<key>`). */
const DIET_KEY = { omnivores: "omnivore", "filter feeder": "filter", nulivore: "nullivore" };

/**
 * The diets of a species, each with its label and the tooltip that says what it eats.
 * @returns {{label: string, tip: string}[]}
 */
export function dietEntries(values) {
    const entries = [];
    for (const value of asList(values)) {
        const lower = value.toLowerCase();
        const label = isFrench() ? DIET_FR[lower] ?? value : value;
        if (entries.some((entry) => entry.label === label)) continue;
        const helpKey = `PTU.Epopee.SpeciesSheet.DietHelp.${DIET_KEY[lower] ?? lower}`;
        entries.push({ label, tip: game.i18n.has(helpKey) ? game.i18n.localize(helpKey) : "" });
    }
    return entries;
}
export const eggGroupLabels = (values) => translate(EGG_FR, values);

/** A type's name in the player's language ("Grass" -> "Plante"). */
export function typeLabel(type) {
    const key = `PTU.Type.${String(type).toLowerCase()}`;
    const label = game.i18n.localize(key);
    return label === key ? String(type) : label;
}

const escape = (text) => foundry.utils.escapeHTML(String(text ?? ""));

/**
 * Plain text in paragraphs: each blank line starts a new <p>. Text that already holds
 * HTML paragraphs is returned untouched (an entry written in an editor).
 */
export function paragraphsHtml(text) {
    const value = String(text ?? "").trim();
    if (!value) return "";
    if (/<(p|br|div)[\s>/]/i.test(value)) return value;
    return value.split(/\n\s*\n/).map((p) => `<p>${escape(p.trim()).replace(/\n/g, "<br>")}</p>`).join("");
}

/**
 * The behaviour the site's research notes give a species, as a sentence: its category
 * (from temperament and disposition) and how it answers danger. The scores themselves
 * (temperament, disposition, response) are not shown.
 * @param {{temperament: number, disposition: number, response: number, category: string}|null} behavior
 */
export function behaviorText(behavior) {
    if (!behavior?.category) return "";
    const category = localize(`PTU.Epopee.SpeciesSheet.Behavior.${behavior.category}`);
    const response = localize(`PTU.Epopee.SpeciesSheet.Response.${Math.max(-2, Math.min(2, Number(behavior.response) || 0))}`);
    return `${category} ${response}`;
}

/** The short tooltip of a species: name, types, snippet. */
export function speciesTooltipHtml(species) {
    const types = (species.system?.types ?? []).filter((t) => t && t !== "Untyped");
    const typeHtml = types.map((t) => `<span class="pe-type-chip type-${escape(String(t).toLowerCase())}">${escape(typeLabel(t))}</span>`).join("");
    const snippet = species.system?.snippet ? `<div class="pe-species-tip-snippet">${escape(species.system.snippet)}</div>` : "";
    return `<div class="pe-species-tip"><div class="pe-species-tip-head"><b>${escape(species.name)}</b>${typeHtml}</div>${snippet}</div>`;
}
