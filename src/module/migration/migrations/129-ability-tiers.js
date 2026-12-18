import { MigrationBase } from "../base.js";
import { sluggify } from "../../../util/misc.js";
import { abilitiesByTier, duplicateTiers, TIER_NAMES } from "../../actor/pokemon/ability-tiers.js";

/** Is this Ability (source data) the one a species entry names? Same tests as `matchesEntry`. */
function matchesSource(item, entry) {
    if (!item || !entry) return false;
    const sources = [item._stats?.compendiumSource, item.flags?.core?.sourceId].filter(Boolean);
    if (entry.uuid && sources.includes(entry.uuid)) return true;
    const slug = typeof item.system?.slug === "string" && item.system.slug ? item.system.slug : sluggify(item.name ?? "");
    if (entry.slug && slug === entry.slug) return true;
    const name = entry.uuid ? fromUuidSync(entry.uuid, { strict: false })?.name : null;
    return !!name && sluggify(name) === sluggify(item.name ?? "");
}

/**
 * Epopee: the Abilities of a Pokémon that have no tier (`flags.pe.abilityChosen`) get the tier
 * of the list of its species that names them. The level-up window reads the tier to know which
 * slots are taken; without it, the slot was offered again and a second Ability stacked on it.
 *
 * What cannot be settled alone is only reported in the console: two Abilities on one tier (the
 * one to remove is the GM's to say), and an Ability with no tier whose tier is already held.
 */
class Migration129AbilityTiers extends MigrationBase {
    static version = 0.129;

    /** @type {MigrationBase['updateActor']} */
    async updateActor(actor) {
        if (actor.type !== "pokemon") return;
        const species = actor.items?.find(item => item.type === "species");
        const abilities = (actor.items ?? []).filter(item => item.type === "ability");
        if (!species || abilities.length === 0) return;

        const lists = species.system?.abilities ?? {};
        const { inferred } = abilitiesByTier(abilities, lists, matchesSource);
        for (const [item, tier] of inferred) {
            item.flags ??= {};
            item.flags.pe ??= {};
            item.flags.pe.abilityChosen = tier;
        }

        const problems = duplicateTiers(abilities).map(({ tier, items }) => `${tier}: ${items.map(i => i.name).join(", ")}`);
        const named = entry => TIER_NAMES.some(tier => (lists[tier] ?? []).some(e => matchesSource(entry, e)));
        const untiered = abilities
            .filter(item => !item.flags?.pe?.grantedBy && !item.flags?.pe?.abilityChosen && named(item))
            .map(item => item.name);
        if (untiered.length) problems.push(`no tier (its tier is already held): ${untiered.join(", ")}`);

        if (problems.length) console.warn(`PokemonEpopee | migration 0.129 | ${actor.name}: ${problems.join(" | ")}`);
    }
}

export { Migration129AbilityTiers };
