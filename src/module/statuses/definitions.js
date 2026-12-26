/**
 * Epopee: what each Statut does on its resistance roll.
 *
 * Every definition lists its result bands. A band is the set of tiers (Aucune .. Complète,
 * config.js) the rules group under one effect, and its `outcome` says what the engine
 * does: Fragments de PV lost or healed, intensity or duration changed, Coat decaying,
 * clone hurt or healed, status cured. What no system tracks (Actions, movement, targets)
 * is only told: the band's text, `PTU.Epopee.Status.Effect.<slug>.<band>` (or the shared
 * `Trap.*` / `Coat.*` texts), goes on the chat card.
 *
 * Definitions are keyed by the condition's slug, the one stored in the Effets compendium
 * (`system.slug`). The slugs are the English ones the conditions already carried, so a
 * condition copied onto an actor before the translation is still recognised.
 *
 * Pure module - no Foundry globals.
 */

import { TRAP_COMPLETE_REDUCTION } from "./config.js";

const WEAK = ["aucune", "faible"];
const AVERAGE_OR_LESS = ["aucune", "faible", "moyenne"];
const STRONG_OR_MORE = ["forte", "tresForte", "complete"];
const VERY_STRONG_OR_MORE = ["tresForte", "complete"];

/* -------------------------------------------- */
/* Statuts (core)                               */
/* -------------------------------------------- */

const STATUS_DEFINITIONS = {
    infatuation: {
        kind: "status",
        slug: "infatuation",
        pokemonOnly: true,
        typeImmunities: [],
        onRecall: "cure",
        bands: [
            { key: "weak", tiers: WEAK, outcome: () => ({}) },
            { key: "average", tiers: ["moyenne"], outcome: () => ({}) },
            { key: "cured", tiers: STRONG_OR_MORE, outcome: () => ({ cured: true }) }
        ]
    },

    burned: {
        kind: "status",
        slug: "burned",
        typeImmunities: ["Fire"],
        onRecall: "none",
        bands: [
            // "À la fin de son tour, la cible brûlée subit 1/20ème de ses PV max."
            { key: "hurt", tiers: AVERAGE_OR_LESS, outcome: () => ({ hpLoss: 1, atTurnEnd: true }) },
            { key: "nothing", tiers: ["forte"], outcome: () => ({}) },
            { key: "cured", tiers: VERY_STRONG_OR_MORE, outcome: () => ({ cured: true }) }
        ]
    },

    confused: {
        kind: "status",
        slug: "confused",
        typeImmunities: [],
        onRecall: "cure",
        bands: [
            { key: "weak", tiers: WEAK, outcome: () => ({ moderateSelfDamage: true }) },
            { key: "average", tiers: ["moyenne"], outcome: () => ({ moderateSelfDamage: true }) },
            { key: "cured", tiers: STRONG_OR_MORE, outcome: () => ({ cured: true }) }
        ]
    },

    poisoned: {
        kind: "status",
        slug: "poisoned",
        typeImmunities: ["Poison", "Steel"],
        intensity: { start: 2, recall: 2 },
        onRecall: "resetIntensity",
        bands: [
            { key: "worsens", tiers: AVERAGE_OR_LESS, outcome: ({ intensity }) => ({ hpLoss: intensity, intensityDelta: 1 }) },
            { key: "hurt", tiers: ["forte"], outcome: ({ intensity }) => ({ hpLoss: intensity }) },
            { key: "fades", tiers: VERY_STRONG_OR_MORE, outcome: () => ({ intensityDelta: -4, cureAtZero: true }) }
        ]
    },

    frostbite: {
        kind: "status",
        slug: "frostbite",
        typeImmunities: ["Ice"],
        onRecall: "none",
        bands: [
            { key: "hurt", tiers: AVERAGE_OR_LESS, outcome: () => ({ hpLoss: 1, atTurnEnd: true }) },
            { key: "nothing", tiers: ["forte"], outcome: () => ({}) },
            { key: "cured", tiers: VERY_STRONG_OR_MORE, outcome: () => ({ cured: true }) }
        ]
    },

    paralysis: {
        kind: "status",
        slug: "paralysis",
        typeImmunities: ["Electric"],
        onRecall: "none",
        bands: [
            { key: "stuck", tiers: AVERAGE_OR_LESS, outcome: () => ({}) },
            { key: "slowed", tiers: ["forte"], outcome: () => ({}) },
            { key: "cured", tiers: VERY_STRONG_OR_MORE, outcome: () => ({ cured: true }) }
        ]
    },

    fear: {
        kind: "status",
        slug: "fear",
        typeImmunities: [],
        onRecall: "none",
        bands: [
            { key: "flees", tiers: AVERAGE_OR_LESS, outcome: () => ({}) },
            { key: "frozen", tiers: ["forte"], outcome: () => ({}) },
            { key: "cured", tiers: VERY_STRONG_OR_MORE, outcome: () => ({ cured: true }) }
        ]
    },

    rage: {
        kind: "status",
        slug: "rage",
        typeImmunities: [],
        onRecall: "none",
        bands: [
            { key: "enraged", tiers: AVERAGE_OR_LESS, outcome: () => ({}) },
            { key: "nothing", tiers: ["forte"], outcome: () => ({}) },
            { key: "cured", tiers: VERY_STRONG_OR_MORE, outcome: () => ({ cured: true }) }
        ]
    },

    suppressed: {
        kind: "status",
        slug: "suppressed",
        typeImmunities: [],
        onRecall: "none",
        bands: [
            { key: "atWill", tiers: AVERAGE_OR_LESS, outcome: () => ({}) },
            { key: "eot", tiers: ["forte"], outcome: () => ({}) },
            { key: "cured", tiers: VERY_STRONG_OR_MORE, outcome: () => ({ cured: true }) }
        ]
    },

    sleep: {
        kind: "status",
        slug: "sleep",
        typeImmunities: [],
        intensity: { start: 5, recall: 5 },
        // "Chaque niveau d'intensité réduit de -10 le résultat du jet de résistance."
        sleepPenalty: true,
        onRecall: "resetIntensity",
        bands: [
            { key: "asleep", tiers: AVERAGE_OR_LESS, outcome: () => ({ intensityDelta: -1 }) },
            { key: "cured", tiers: STRONG_OR_MORE, outcome: () => ({ cured: true }) }
        ]
    }
};

/* -------------------------------------------- */
/* Pièges (Trap)                                */
/* -------------------------------------------- */

/**
 * "Aucune, Faible, Moyenne, Forte (125-) : Subit l'effet habituel du Piège.
 *  Très Forte (126-150) : La cible arrive à se déplacer pour ce tour.
 *  Complète (151+) : Réduit la durée du Piège de 4 tours."
 *
 * A Trap's duration is the Effect's own (`system.duration`, in rounds, or the encounter
 * for Barrage): Foundry's effect tracker removes it when it runs out. The engine only
 * shortens it on a Complète roll.
 */
function makeTrap(slug, { rounds, damage = 0, extendsOnReapply = 0 } = {}) {
    return {
        kind: "trap",
        slug,
        typeImmunities: [],
        onRecall: "cure",
        trap: { rounds, damage, extendsOnReapply },
        bands: [
            { key: "usual", tiers: ["aucune", "faible", "moyenne", "forte"], outcome: () => (damage ? { hpLoss: damage } : {}) },
            { key: "escape", tiers: ["tresForte"], outcome: () => ({}) },
            { key: "loosens", tiers: ["complete"], outcome: () => ({ durationDelta: -TRAP_COMPLETE_REDUCTION }) }
        ]
    };
}

const TRAP_DEFINITIONS = {
    immobilized: makeTrap("immobilized", { rounds: 1 }),
    secretion: makeTrap("secretion", { rounds: 5, extendsOnReapply: 2 }),
    "time-howl": makeTrap("time-howl", { rounds: 20 }),
    "flame-dance": makeTrap("flame-dance", { rounds: 5, damage: 1 }),
    "magma-vortex": makeTrap("magma-vortex", { rounds: 5, damage: 2 }),
    "free-fall": makeTrap("free-fall", { rounds: 1 }),
    "sand-tomb": makeTrap("sand-tomb", { rounds: 5, damage: 1 }),
    "ice-age": makeTrap("ice-age", { rounds: 1 }),
    embrace: makeTrap("embrace", { rounds: 5, damage: 1 }),
    block: makeTrap("block", { rounds: null }),
    binding: makeTrap("binding", { rounds: 5, damage: 1 }),
    clamp: makeTrap("clamp", { rounds: 5, damage: 1 }),
    siphon: makeTrap("siphon", { rounds: 5, damage: 1 }),
    "spirit-lock": makeTrap("spirit-lock", { rounds: 5 }),
    harassment: makeTrap("harassment", { rounds: 5, damage: 3 })
};

/* -------------------------------------------- */
/* Manteaux (Coat)                              */
/* -------------------------------------------- */

/**
 * "Aucune, Faible, Moyenne (100-) : L'effet se termine dans 2 jets de statut, s'il n'est
 *  pas renouvelé par un jet fort ou complet.
 *  Forte (101-125) : L'effet continue / redevient illimité.
 *  Très Forte, Complète (126+) : L'effet continue / redevient illimité, et <bonus>."
 *
 * `heal`: Fragments de PV healed at the start of every turn (Racines, Anneau Hydro);
 * `bonusHeal`: one more on a Très Forte or Complète roll.
 */
function makeCoat(slug, { heal = 0, bonusHeal = 0 } = {}) {
    return {
        kind: "coat",
        slug,
        typeImmunities: [],
        onRecall: "cure",
        bands: [
            { key: "decays", tiers: AVERAGE_OR_LESS, outcome: () => ({ decay: "start", ...(heal ? { heal } : {}) }) },
            { key: "renewed", tiers: ["forte"], outcome: () => ({ decay: "reset", ...(heal ? { heal } : {}) }) },
            { key: "empowered", tiers: VERY_STRONG_OR_MORE, outcome: () => ({ decay: "reset", ...((heal + bonusHeal) ? { heal: heal + bonusHeal } : {}) }) }
        ]
    };
}

const COAT_DEFINITIONS = {
    "fire-whirl": makeCoat("fire-whirl"),
    "mud-throw": makeCoat("mud-throw"),
    "powder-cloud": {
        kind: "coat",
        slug: "powder-cloud",
        typeImmunities: [],
        intensity: { start: 1, recall: null },
        onRecall: "cure",
        // "Si la cible utilise une capacité de type Feu, guérit la cible et inflige 4/20ème
        // des PVs de celle-ci pour chaque niveau d'intensité": 4 Fragments de PV per level,
        // resolved by the move the coat grants (Détonation de Poudre, runStatusAction).
        detonation: { action: "powder-cloud-detonation", hpFragmentsPerIntensity: 4 },
        bands: [
            { key: "grows", tiers: AVERAGE_OR_LESS, outcome: () => ({ intensityDelta: 1 }) },
            { key: "nothing", tiers: ["forte"], outcome: () => ({}) },
            { key: "thins", tiers: VERY_STRONG_OR_MORE, outcome: () => ({ intensityDelta: -1, cureAtZero: true }) }
        ]
    },
    roots: makeCoat("roots", { heal: 1, bonusHeal: 1 }),
    "aurora-veil": makeCoat("aurora-veil"),
    "mist-coat": makeCoat("mist-coat"),
    "power-coat": makeCoat("power-coat"),
    substitute: {
        // The condition's value is the clone's HP: named "Clonage (12 PV)" (PTUCondition#prepareBaseData).
        valueUnit: "hp",
        kind: "coat",
        slug: "substitute",
        typeImmunities: [],
        // The condition's value is the clone's HP.
        clone: true,
        onRecall: "cure",
        bands: [
            { key: "hurt", tiers: AVERAGE_OR_LESS, outcome: () => ({ cloneDelta: -1 }) },
            { key: "nothing", tiers: ["forte"], outcome: () => ({}) },
            { key: "healed", tiers: VERY_STRONG_OR_MORE, outcome: () => ({ cloneDelta: 1 }) }
        ]
    },
    "aqua-ring": makeCoat("aqua-ring", { heal: 1, bonusHeal: 1 })
};

const ALL_STATUS_DEFINITIONS = { ...STATUS_DEFINITIONS, ...TRAP_DEFINITIONS, ...COAT_DEFINITIONS };

/** The definition of a condition slug, or null. */
function statusDefinition(slug) {
    return Object.hasOwn(ALL_STATUS_DEFINITIONS, slug ?? "") ? ALL_STATUS_DEFINITIONS[slug] : null;
}

/**
 * What a condition does when its bearer has it already: no second copy, ever. The turns of a Trap that
 * lengthens (Sécrétion) are added by PTUCondition#_preCreate, an intensity goes up by 1, the rest is
 * left as it is - the clone of Clonage too, whose value is HP.
 * @param {string} slug
 * @param {boolean} valued the condition has a value
 * @returns {"extend"|"increase"|"keep"}
 */
function whenReapplied(slug, valued = false) {
    const definition = statusDefinition(slug);
    if (definition?.trap?.extendsOnReapply) return "extend";
    return valued && definition?.valueUnit !== "hp" ? "increase" : "keep";
}

export { STATUS_DEFINITIONS, TRAP_DEFINITIONS, COAT_DEFINITIONS, ALL_STATUS_DEFINITIONS, statusDefinition, whenReapplied };
