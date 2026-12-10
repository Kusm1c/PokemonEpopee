/**
 * Epopee: the countdowns a status roll moves.
 * Pure module - no Foundry globals.
 */

import { COAT_DECAY_ROLLS } from "./config.js";

/**
 * Manteaux: "L'effet se termine dans 2 jets de statut, s'il n'est pas renouvelé par un
 * jet fort ou complet." The countdown lives on the condition (flags.pe.status.decay):
 * null while the Coat is unlimited.
 *
 * A first weak roll starts it at 2; each further weak roll takes 1 off; at 0 the Coat
 * ends. A Forte or better roll makes it unlimited again.
 *
 * @param {number|null} current
 * @param {"start"|"reset"|undefined} decay the band's outcome
 * @returns {{value: number|null, ended: boolean}}
 */
function resolveDecay(current, decay) {
    if (decay === "reset") return { value: null, ended: false };
    if (decay !== "start") return { value: current ?? null, ended: false };

    const value = typeof current === "number" ? current - 1 : COAT_DECAY_ROLLS;
    return { value, ended: value <= 0 };
}

/**
 * Pièges: the Effect's duration after a roll that shortens it.
 *
 * `system.duration.value` counts rounds from the Effect's start, so taking N off it takes
 * N off the turns left; the Trap ends when none are left.
 *
 * @param {number|null} total the Effect's duration in rounds, null when not counted in rounds
 * @param {number} remaining the rounds left (BaseEffectPTU#remainingDuration)
 * @param {number|undefined} delta
 * @returns {{value: number|null, ended: boolean}}
 */
function resolveTrapDuration(total, remaining, delta) {
    if (typeof total !== "number" || typeof delta !== "number") return { value: total ?? null, ended: false };
    const value = Math.max(0, total + delta);
    const left = (Number.isFinite(remaining) ? remaining : total) + delta;
    return { value, ended: left <= 0 };
}

export { resolveDecay, resolveTrapDuration };
