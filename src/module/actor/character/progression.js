/**
 * Trainer progression: how many Feats (Traits) and Edges (Atouts) a Trainer may hold.
 *
 * Epopee rules:
 *   - Feats : FEATS_PER_LEVEL per Trainer level (1 at level 1).
 *   - Edges : EDGES_AT_LEVEL_1 at level 1, then +1 every EDGES_EVERY levels (2, 4, 6...).
 *
 * To grant extra Feats / Edges at specific levels, add a row to EXTRA_BY_LEVEL. A row is
 * given once, at that level, and is kept for every higher level (cumulative):
 *
 *   const EXTRA_BY_LEVEL = {
 *       5:  { feats: 1 },             // +1 Feat from level 5 on
 *       10: { edges: 1 },             // +1 Edge from level 10 on
 *       20: { feats: 2, edges: 1 }    // both at once
 *   };
 *
 * Kept separate from the actor so the numbers can be retuned without touching logic.
 */

const FEATS_PER_LEVEL = 1;
const EDGES_AT_LEVEL_1 = 3;
const EDGES_EVERY = 2;

/** Extra Feats / Edges granted at a given level, on top of the base rule. */
const EXTRA_BY_LEVEL = {
};

function extraUpTo(level, key) {
    return Object.entries(EXTRA_BY_LEVEL)
        .filter(([lvl]) => Number(lvl) <= level)
        .reduce((sum, [, row]) => sum + (Number(row[key]) || 0), 0);
}

/** Maximum number of Feats at this Trainer level (before actor modifiers). */
function trainerFeatMax(level) {
    level = Math.max(0, Math.floor(Number(level) || 0));
    return level * FEATS_PER_LEVEL + extraUpTo(level, "feats");
}

/** Maximum number of Edges at this Trainer level (before actor modifiers). */
function trainerEdgeMax(level) {
    level = Math.max(0, Math.floor(Number(level) || 0));
    if (level < 1) return 0;
    return EDGES_AT_LEVEL_1 + Math.floor(level / EDGES_EVERY) + extraUpTo(level, "edges");
}

/**
 * "Niveau maximum de contrôle des Pokémon, défini par le level." The Trainer's level, unless
 * the sheet's override is filled in (an empty override follows the level).
 * @param {object} trainer a "character" actor
 * @returns {number}
 */
function maxControlLevel(trainer) {
    const override = trainer?.system?.epopee?.maxControlLevelOverride;
    if (override !== null && override !== undefined && override !== "" && Number.isFinite(Number(override))) {
        return Number(override);
    }
    return Number(trainer?.system?.level?.current ?? 1) || 1;
}

/** Was the Contrôle max typed in rather than following the level? */
function isMaxControlOverridden(trainer) {
    const override = trainer?.system?.epopee?.maxControlLevelOverride;
    return override !== null && override !== undefined && override !== "";
}

export { EXTRA_BY_LEVEL, trainerFeatMax, trainerEdgeMax, maxControlLevel, isMaxControlOverridden }
