/**
 * Epopee: the numbers of the status resistance rolls (jets de statut).
 *
 * "Au début du tour d'un Pokémon ou Dresseur affecté d'un ou plusieurs Statuts, il jette
 *  1d100 augmenté de son Fragment de Vitesse pour chaque statut."
 *
 * Pure module - no Foundry globals - so scripts/test-status-engine.mjs can load it.
 */

/** The die of a status roll. */
const STATUS_DIE = 100;

/** The result bands, by the highest total that falls in each. */
const STATUS_TIERS = [
    { id: "aucune", max: 50 },
    { id: "faible", max: 75 },
    { id: "moyenne", max: 100 },
    { id: "forte", max: 125 },
    { id: "tresForte", max: 150 },
    { id: "complete", max: Infinity }
];

/** Each Action sacrificed in the pop-up adds this to every status roll of the turn. */
const SACRIFICE_BONUS = 25;

/**
 * The Actions a character may sacrifice, by actor type, in the order the pop-up lists them.
 * Pokémon: Déplacement, Capacité. Dresseur: Déplacement, Dresseur, Commandement.
 */
const SACRIFICE_ACTIONS = {
    pokemon: ["deplacement", "capacite"],
    character: ["deplacement", "dresseur", "commandement"]
};

/** Sommeil: each level of intensity takes this off the roll. */
const SLEEP_PENALTY_PER_INTENSITY = 10;

/** Manteaux: a weak roll ends the Coat after this many further status rolls. */
const COAT_DECAY_ROLLS = 2;

/** Pièges: a Complète roll takes this many turns off the Trap. */
const TRAP_COMPLETE_REDUCTION = 4;

/** Paralysie: the Speed the Fragment de Vitesse is read on is divided by this. */

/** Fragment de PV: 1/20 of max HP, rounded up. */
const HP_FRAGMENT_DENOMINATOR = 20;

export {
    STATUS_DIE,
    STATUS_TIERS,
    SACRIFICE_BONUS,
    SACRIFICE_ACTIONS,
    SLEEP_PENALTY_PER_INTENSITY,
    COAT_DECAY_ROLLS,
    TRAP_COMPLETE_REDUCTION,
    HP_FRAGMENT_DENOMINATOR
};
