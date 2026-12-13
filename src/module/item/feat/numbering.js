/**
 * Epopee: class Traits are numbered in their name - "00 - En avant !",
 * "01a - Sous les feux des projecteurs": the number of Traits of the Class needed to take
 * it, then a letter when several Traits of the Class share that number. The Class itself is
 * "00 - <Classe>".
 *
 * Wherever a Trait or a Class is named without its number (a Trait's `system.class`, the
 * "[origin]" suffix of a granted item, the "Capacités de <Classe>" lists), strip it here.
 */

const TRAIT_NUMBER_RE = /^\s*\d{2}[a-z]?\s+-\s+/;

/** "01a - Sous les feux des projecteurs" -> "Sous les feux des projecteurs" */
function stripTraitNumber(name) {
    return String(name ?? "").replace(TRAIT_NUMBER_RE, "");
}

export { TRAIT_NUMBER_RE, stripTraitNumber };
