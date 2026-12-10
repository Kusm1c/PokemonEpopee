/**
 * Epopee: the arithmetic of a status roll - tiers, Fragments, the flat bonuses.
 * Pure module - no Foundry globals.
 */

import {
    STATUS_TIERS,
    SACRIFICE_BONUS,
    SLEEP_PENALTY_PER_INTENSITY,
    HP_FRAGMENT_DENOMINATOR
} from "./config.js";

/** The tier a roll total falls in. */
function resolveTier(total) {
    return STATUS_TIERS.find(tier => total <= tier.max) ?? STATUS_TIERS[STATUS_TIERS.length - 1];
}

/** Fragment de PV: 1/20 of max HP, rounded up (0 for no HP). */
function hpFragment(maxHp, denominator = HP_FRAGMENT_DENOMINATOR) {
    const n = Number(maxHp);
    if (!Number.isFinite(n) || n <= 0) return 0;
    return Math.ceil(n / denominator);
}

/**
 * Fragment de Vitesse: 25 % of the Speed, rounded up. The Speed is read already halved
 * when a rule halves it (Paralysie: `system.stats.spd.halved`, calculateStatTotal).
 * @param {number} speed the Speed before MdS (statForFormula)
 */
function speedFragment(speed) {
    const n = Number(speed);
    if (!Number.isFinite(n) || n <= 0) return 0;
    return Math.ceil(n / 4);
}

/** Sommeil: -10 per level of intensity. */
function sleepPenalty(intensity) {
    const n = Math.max(0, Number(intensity) || 0);
    return n ? -n * SLEEP_PENALTY_PER_INTENSITY : 0;
}

/** +25 per sacrificed Action. */
function sacrificeBonus(actionCount) {
    return Math.max(0, Number(actionCount) || 0) * SACRIFICE_BONUS;
}

export { resolveTier, hpFragment, speedFragment, sleepPenalty, sacrificeBonus };
