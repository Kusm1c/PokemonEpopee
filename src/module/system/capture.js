/**
 * Epopee: the capture check reads like every other check of the system: 1d100 + the
 * thrower's bonuses, against a difficulty, and the higher the better on both sides.
 *
 *   roll       = 1d100 + Trainer level + Poke Ball + Traits, items...
 *   difficulty = 1 + the target's modifiers (positive = harder to capture)
 *
 * This is PTR's capture check mirrored (roll under 100 + the target's modifiers), with
 * the same chances for the sum. A natural 95 or more always captures; a 1 does nothing special.
 *
 * Pure module - no Foundry globals - so it can be exercised from a test script.
 */

import { ballBonusLines, ballBonuses } from "./ball-bonus.js";

/** The difficulty of a target with no modifier. */
const CAPTURE_BASE_DC = 1;

/** A die result from this one up always captures. */
const CAPTURE_NATURAL = 95;

/**
 * What the target's Hit Points add to the difficulty.
 * @param {number} value current Hit Points
 * @param {number} percent current Hit Points, as a percentage of the maximum
 */
function captureHpDifficulty(value, percent) {
    if (Number(value) === 1) return -30;
    if (percent > 75) return 30;
    if (percent >= 50) return 15;
    if (percent >= 25) return 0;
    if (percent > 0) return -15;
    return 0; // TODO: Add option for "can't capture fainted pokemon"
}

/**
 * @param {{natural: number, total: number, dc: number}} roll the die, the roll's total and the difficulty
 * @returns {"crit-hit"|"hit"|"miss"}
 */
function captureDegree({ natural, total, dc }) {
    if (natural >= CAPTURE_NATURAL) return "crit-hit";
    return total >= dc ? "hit" : "miss";
}

/**
 * The bonus of one of the four Balls of variable value that carry no `system.ball` yet (owned
 * copies made before it): the others are written on the item (system/ball-bonus.js).
 *
 * @param {string} slug the Ball's slug
 * @param {object} [facts] see evaluateBonus
 * @returns {number} 0 for any other Ball
 */
function ballSituationalBonus(slug, facts = {}) {
    return ballBonusLines(ballBonuses(null, slug), facts).reduce((total, line) => total + line.value, 0);
}

export { CAPTURE_BASE_DC, CAPTURE_NATURAL, ballSituationalBonus, captureHpDifficulty, captureDegree };
