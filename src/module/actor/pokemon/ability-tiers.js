/**
 * Epopee: the tier (basic / advanced / high) each Ability of a Pokémon was chosen for.
 *
 * The tier is stored on the Ability itself (`flags.pe.abilityChosen`), but only the generator and
 * the level-up window write it. An Ability that got there another way (dropped on the sheet, a
 * Pokémon from another world, a species entry the generator skipped) has no tier, and the
 * level-up window used to take its slot for empty: the player chose a second Ability for the
 * tier, and both stayed.
 *
 * Pure functions, no Foundry dependency: tested by scripts/test-ability-tiers.mjs.
 */

/** The tiers in the order they unlock, with the level that unlocks each. */
const ABILITY_TIERS = Object.freeze({ basic: 0, advanced: 20, high: 40 });
const TIER_NAMES = Object.freeze(Object.keys(ABILITY_TIERS));

const tierOf = (item) => item?.flags?.pe?.abilityChosen;
const isGranted = (item) => !!item?.flags?.pe?.grantedBy;
const isTier = (value) => TIER_NAMES.includes(value);

/**
 * The Ability that holds each tier.
 *
 * An Ability with a tier holds it. An Ability without one holds the first tier, in the order
 * basic, advanced, high, that no other Ability holds and whose species list names it: that is
 * where it came from. Abilities a Trait granted never hold a tier, and neither does one that
 * names no list (given by hand): both are left alone.
 *
 * @template T
 * @param {T[]} owned the Pokémon's Abilities
 * @param {{basic?: object[], advanced?: object[], high?: object[]}} lists the species' lists
 * @param {(item: T, entry: object) => boolean} matches does this owned Ability match that entry
 * @returns {{held: Record<string, T|undefined>, inferred: Map<T, string>, extras: T[]}}
 *   `held` the Ability of each tier, `inferred` the tier given to those that had none, `extras`
 *   the Abilities with a tier that another one already holds (the later ones).
 */
function abilitiesByTier(owned, lists, matches) {
    const held = {};
    const extras = [];
    const inferred = new Map();
    const untiered = [];

    for (const item of owned ?? []) {
        if (isGranted(item)) continue;
        const tier = tierOf(item);
        if (isTier(tier)) {
            if (held[tier]) extras.push(item);
            else held[tier] = item;
        }
        else untiered.push(item);
    }

    for (const tier of TIER_NAMES) {
        if (held[tier]) continue;
        const entries = lists?.[tier] ?? [];
        const found = untiered.find(item => !inferred.has(item) && entries.some(entry => matches(item, entry)));
        if (!found) continue;
        held[tier] = found;
        inferred.set(found, tier);
    }

    return { held, inferred, extras };
}

/**
 * The Abilities of a tier after the level-up, but for the ones about to be removed.
 * @template T
 * @param {T[]} owned
 * @param {string} tier
 * @param {Set<string>} removedIds ids of the Abilities the level-up deletes
 * @param {(item: T) => boolean} [isChosen] true for the Ability the level-up itself keeps in that tier
 */
function tierOccupants(owned, tier, removedIds = new Set(), isChosen = () => false) {
    return (owned ?? []).filter(item =>
        !isGranted(item)
        && tierOf(item) === tier
        && !removedIds.has(item.id ?? item._id)
        && !isChosen(item));
}

/**
 * Pokémon with two Abilities on one tier, from their Abilities.
 * @returns {{tier: string, items: object[]}[]}
 */
function duplicateTiers(owned) {
    const result = [];
    for (const tier of TIER_NAMES) {
        const items = (owned ?? []).filter(item => !isGranted(item) && tierOf(item) === tier);
        if (items.length > 1) result.push({ tier, items });
    }
    return result;
}

export { ABILITY_TIERS, TIER_NAMES, abilitiesByTier, tierOccupants, duplicateTiers };
